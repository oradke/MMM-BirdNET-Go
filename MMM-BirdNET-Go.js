Module.register("MMM-BirdNET-Go", {

  defaults: {
    host: "localhost",
    port: 8080,
    logRaw: false,
    displayTitle: true,
    overrideTitle: "",
    locale: "",
    maxImageHeight: null,
    maxImageWidth: null,
    displayImage: true,
    displayScientificname: true,
    displayDate: true,
    displayTime: true,
    displayConfidence: true
  },

  /**
   * Apply the default styles.
   */
  getStyles() {
    return ["birdnet-go.css"]
  },

  /**
   * Pseudo-constructor for our module. Initialize stuff here.
   */
  start() {
    this.templateContent = ""
    this.lastContent = this.templateContent
    this.hasDetection = false
    this.connectionError = false
    this.connectionStatus = ""
    this.birdnetBaseUrl = undefined
    this.imageUrl = ""
    this.imageAlt = ""
    this.locale = undefined
    for (const [source, locale] of [["module", this.config.locale], ["global", globalThis.config?.locale]]) {
      if (locale === undefined || locale === "") {
        continue
      }
      try {
        if (typeof locale !== "string") {
          throw new TypeError("Locale must be a string")
        }
        Intl.getCanonicalLocales(locale)
        this.locale = locale
        break
      } catch (error) {
        if (!(error instanceof TypeError) && !(error instanceof RangeError)) {
          throw error
        }
        Log.warn(`MMM-BirdNET-Go: Invalid ${source} locale configuration: ${error.message}`)
      }
    }
    for (const option of ["maxImageHeight", "maxImageWidth"]) {
      const value = this.config[option]
      if (value !== null && value !== undefined && (typeof value !== "number" || !Number.isFinite(value) || value < 0)) {
        this.templateContent = `Invalid ${option}: expected a non-negative number of pixels or null`
        this.connectionError = true
        Log.error(`MMM-BirdNET-Go: ${this.templateContent}`)
        return
      }
    }
    const port = this.config.port ?? this.defaults.port
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      this.templateContent = "Invalid port: expected a whole number from 1 to 65535"
      this.connectionError = true
      Log.error(`MMM-BirdNET-Go: ${this.templateContent}`)
      return
    }
    this.sendSocketNotification("CONFIG", { host: this.config.host, port, logRaw: this.config.logRaw })
  },

  /**
   * Handle notifications received by the node helper.
   * So we can communicate between the node helper and the module.
   *
   * @param {string} notification - The notification identifier.
   * @param {any} payload - The payload data`returned by the node helper.
   */
  socketNotificationReceived: function (notification, payload) {
    if (notification === "LOG") {
      if (payload && ["info", "warn", "error"].includes(payload.level) && typeof payload.message === "string") {
        Log[payload.level](payload.message)
      } else {
        Log.error("MMM-BirdNET-Go: Invalid log notification", payload)
      }
    } else if (notification === "DETECTION") {
      const content = this.formatDetection(payload)
      if (content === null) {
        if (this.config.logRaw === true) {
          Log.error("MMM-BirdNET-Go: Invalid detection payload", payload)
        } else {
          Log.error("MMM-BirdNET-Go: Invalid detection payload")
        }
        return
      }
      this.templateContent = content
      this.lastContent = this.templateContent
      this.imageUrl = this.getImageUrl(payload)
      this.imageAlt = payload.commonName
      this.hasDetection = true
      this.connectionError = false
      this.updateDom()
    } else if (notification === "CONNECTION") {
      this.connectionStatus = payload.status
      if (payload.status === "error") {
        this.templateContent = payload.message
        this.connectionError = true
      } else if (payload.status === "connected") {
        this.birdnetBaseUrl = payload.baseUrl
        this.templateContent = this.hasDetection ? this.lastContent : payload.message
        this.connectionError = false
      } else if (payload.status === "connecting" && !this.connectionError) {
        this.templateContent = payload.message
      }
      this.updateDom()
    }
  },

  getImageUrl(detection) {
    const url = (detection.birdImage ?? detection.birdimage)?.url
    if (url === undefined || url === null || url === "") {
      return ""
    }
    if (typeof url !== "string") {
      Log.error("MMM-BirdNET-Go: Invalid bird image URL")
      return ""
    }
    if (!url.trim()) {
      return ""
    }
    try {
      const imageUrl = new URL(url, this.birdnetBaseUrl)
      if (imageUrl.protocol !== "http:" && imageUrl.protocol !== "https:") {
        throw new TypeError("Image URL must use HTTP or HTTPS")
      }
      return imageUrl.href
    } catch (error) {
      if (!(error instanceof TypeError)) {
        throw error
      }
      Log.error(`MMM-BirdNET-Go: Invalid bird image URL: ${error.message}`)
      return ""
    }
  },

  formatDetection(detection) {
    if (!detection || typeof detection !== "object"
      || !["commonName", "scientificName", "date", "time"].every(key =>
        typeof detection[key] === "string" && detection[key].trim())
      || typeof detection.confidence !== "number" || !Number.isFinite(detection.confidence)
      || detection.confidence < 0 || detection.confidence > 1) {
      return null
    }

    const detectedAt = new Date(`${detection.date}T${detection.time}`)
    if (Number.isNaN(detectedAt.getTime())) {
      return null
    }

    const showDate = this.config.displayDate !== false
    const showTime = this.config.displayTime !== false
    const details = []
    if (showDate && showTime) {
      details.push(detectedAt.toLocaleString(this.locale))
    } else if (showDate) {
      details.push(detectedAt.toLocaleDateString(this.locale))
    } else if (showTime) {
      details.push(detectedAt.toLocaleTimeString(this.locale))
    }
    if (this.config.displayConfidence !== false) {
      details.push(`Confidence: ${(detection.confidence * 100).toFixed(0)}%`)
    }

    const name = this.config.displayScientificname !== false
      ? `${detection.commonName} (${detection.scientificName})`
      : detection.commonName
    return details.length ? `${name}\n${details.join(" | ")}` : name
  },

  /**
   * Render the page we're on.
   */
  getDom() {
    const wrapper = document.createElement("div")
    if (this.config.displayTitle !== false) {
      const title = document.createElement("b")
      title.className = "birdnet-title"
      title.textContent = this.config.overrideTitle || "BirdNET-Go Detections"
      wrapper.appendChild(title)
      wrapper.appendChild(document.createElement("br"))
    }
    if (this.config.displayImage !== false && this.hasDetection && !this.connectionError && this.connectionStatus !== "connecting" && this.imageUrl) {
      const image = document.createElement("img")
      image.className = "bird-image"
      image.src = this.imageUrl
      image.alt = this.imageAlt
      if (typeof this.config.maxImageHeight === "number") {
        image.style.maxHeight = `${this.config.maxImageHeight}px`
      }
      if (typeof this.config.maxImageWidth === "number") {
        image.style.maxWidth = `${this.config.maxImageWidth}px`
      }
      image.onerror = () => Log.error(`MMM-BirdNET-Go: Failed to load bird image: ${image.src}`)
      wrapper.appendChild(image)
    }
    const content = document.createElement("span")
    content.className = "detection-content"
    if (this.connectionError) {
      content.className += " connection-error"
    }
    if (this.hasDetection && !this.connectionError && this.connectionStatus !== "connecting") {
      if (this.config.displayDate !== false || this.config.displayTime !== false || this.config.displayConfidence !== false) {
        const separator = this.templateContent.lastIndexOf("\n")
        content.textContent = this.templateContent.slice(0, separator + 1)
        const details = document.createElement("span")
        details.className = "detection-details"
        details.textContent = this.templateContent.slice(separator + 1)
        content.appendChild(details)
      } else {
        content.textContent = this.templateContent
      }
    } else {
      content.textContent = this.templateContent
    }
    wrapper.appendChild(content)

    return wrapper
  },

})
