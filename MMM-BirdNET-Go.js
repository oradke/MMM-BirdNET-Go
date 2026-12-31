Module.register("MMM-BirdNET-Go", {

  defaults: {
    host: "localhost",
    logRaw: false,
    locale: "",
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
    const locale = this.config.locale === undefined ? "" : this.config.locale
    try {
      if (typeof locale !== "string") {
        throw new TypeError("Locale must be a string")
      }
      if (locale) {
        Intl.getCanonicalLocales(locale)
      }
    } catch (error) {
      if (!(error instanceof TypeError) && !(error instanceof RangeError)) {
        throw error
      }
      this.templateContent = `Invalid locale configuration: ${error.message}`
      this.connectionError = true
      Log.error(`MMM-BirdNET-Go: ${this.templateContent}`)
      return
    }
    this.locale = locale || undefined
    this.sendSocketNotification("CONFIG", { host: this.config.host, logRaw: this.config.logRaw })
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
      this.hasDetection = true
      this.connectionError = false
      this.updateDom()
    } else if (notification === "CONNECTION") {
      this.connectionStatus = payload.status
      if (payload.status === "error") {
        this.templateContent = payload.message
        this.connectionError = true
      } else if (payload.status === "connected") {
        this.templateContent = this.lastContent
        this.connectionError = false
      } else if (payload.status === "connecting" && !this.connectionError) {
        this.templateContent = payload.message
      }
      this.updateDom()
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
    wrapper.innerHTML = "<b>BirdNET-Go Detections</b><br />"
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
    } else if (this.connectionError || this.hasDetection || this.connectionStatus === "connecting") {
      content.textContent = this.templateContent
    } else {
      content.innerHTML = this.templateContent
    }
    wrapper.appendChild(content)

    return wrapper
  },

})
