const NodeHelper = require("node_helper")
const Log = require("logger")
const http = require("node:http")

module.exports = NodeHelper.create({

  logToConsoles(level, message) {
    Log[level](message)
    this.sendSocketNotification("LOG", { level, message })
  },

  socketNotificationReceived(notification, payload) {
    if (notification === "CONFIG") {
      this.stopStream()
      this.logRaw = payload.logRaw === true
      this.port = payload.port
      this.startStream(payload.host || "localhost")
    }
  },

  startStream(host) {
    this.streamHost = host
    const normalizedHost = String(host)
      .trim()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/:\d+$/, "")
    const baseUrl = `http://${normalizedHost}:${this.port ?? 8080}/`
    const url = `${baseUrl}api/v2/detections/stream`

    this.sseBuffer = ""
    this.logToConsoles("info", `MMM-BirdNET-Go: Connecting to ${url}`)
    this.sendSocketNotification("CONNECTION", { status: "connecting", message: `Connecting to ${url}` })
    let request
    try {
      request = http.get(url, (response) => {
        if (this.streamRequest !== request) {
          response.resume()
          return
        }
        if (response.statusCode !== 200) {
          const message = `Connection to ${url} failed with HTTP ${response.statusCode}`
          this.logToConsoles("error", `MMM-BirdNET-Go: ${message}`)
          this.sendSocketNotification("CONNECTION", { status: "error", message })
          response.resume()
          this.scheduleReconnect(host)
          return
        }

        this.logToConsoles("info", `MMM-BirdNET-Go: Connected to ${url}`)
        this.sendSocketNotification("CONNECTION", { status: "connected", message: `Connected to ${url}, waiting for detections...`, baseUrl })
        response.setEncoding("utf8")
        response.on("data", chunk => this.processSseChunk(chunk))
        response.on("end", () => {
          if (this.streamRequest !== request) return
          const message = `Connection to ${url} ended`
          this.logToConsoles("warn", `MMM-BirdNET-Go: ${message}`)
          this.sendSocketNotification("CONNECTION", { status: "error", message })
          this.scheduleReconnect(host)
        })
        response.on("error", (error) => {
          if (this.streamRequest !== request) return
          const message = `Stream error from ${url}: ${error.message}`
          this.logToConsoles("error", `MMM-BirdNET-Go: ${message}`)
          this.sendSocketNotification("CONNECTION", { status: "error", message })
          this.scheduleReconnect(host)
        })
      })
    } catch (error) {
      const message = `Connection to ${url} failed: ${error.message}`
      this.logToConsoles("error", `MMM-BirdNET-Go: ${message}`)
      this.sendSocketNotification("CONNECTION", { status: "error", message })
      this.scheduleReconnect(host)
      return
    }

    this.streamRequest = request
    request.on("error", (error) => {
      if (this.streamRequest !== request) return
      const message = `Connection to ${url} failed: ${error.message}`
      this.logToConsoles("error", `MMM-BirdNET-Go: ${message}`)
      this.sendSocketNotification("CONNECTION", { status: "error", message })
      this.scheduleReconnect(host)
    })
  },

  stopStream() {
    this.streamHost = null
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.streamRequest) {
      this.streamRequest.destroy()
      this.streamRequest = null
    }
  },

  scheduleReconnect(host) {
    if (this.streamHost !== host) {
      return
    }
    if (this.reconnectTimer) {
      return
    }
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.startStream(host)
    }, 60_000)
  },

  processSseChunk(chunk) {
    this.sseBuffer += chunk.replace(/\r\n/g, "\n").replace(/\r/g, "\n")

    let separatorIndex = this.sseBuffer.indexOf("\n\n")
    while (separatorIndex !== -1) {
      const eventBlock = this.sseBuffer.slice(0, separatorIndex)
      this.sseBuffer = this.sseBuffer.slice(separatorIndex + 2)
      separatorIndex = this.sseBuffer.indexOf("\n\n")

      let eventName = ""
      const dataLines = []
      for (const line of eventBlock.split("\n")) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim()
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trimStart())
        }
      }

      if (eventName === "detection" && dataLines.length > 0) {
        const json = dataLines.join("\n")
        let detection
        try {
          detection = JSON.parse(json)
        } catch (error) {
          const detail = this.logRaw ? `: ${error.message}` : ""
          this.logToConsoles("error", `MMM-BirdNET-Go: Invalid detection JSON${detail}`)
          continue
        }
        if (this.logRaw) {
          this.logToConsoles("info", `MMM-BirdNET-Go: Received detection: ${json}`)
        }
        this.sendSocketNotification("DETECTION", detection)
      }
    }
  },
})
