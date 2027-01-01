# MMM-BirdNET-Go
*MMM-BirdNET-Go* is a module for [MagicMirror²](https://github.com/MagicMirrorOrg/MagicMirror) that displays detections from [BirdNET-Go](https://github.com/tphakala/birdnet-go). The module uses the BirdNET-Go API v2 Server-Sent Events (SSE) interface to receive bird detections in real time.

## Screenshot

![Example of MMM-BirdNET-Go](./screenshot.png)

## Installation

### Prerequisites
MMM-BirdNET requires a BirdNET-Go installation with API v2 SSE support.

API availability and event payloads may vary between BirdNET-Go releases. Future API changes may require corresponding updates to MMM-BirdNET.

### Install

In your terminal, go to the modules directory and clone the repository:

```bash
cd ~/MagicMirror/modules
git clone https://github.com/oradke/MMM-BirdNET-Go.git
```

### Update

Go to the module directory and pull the latest changes:

```bash
cd ~/MagicMirror/modules/MMM-BirdNET-Go
git pull
```

## Configuration

To use this module, you have to add a configuration object to the modules array in the `config/config.js` file.

### Example configuration

Minimal configuration to use the module:

```js
    {
        module: 'MMM-BirdNET-Go',
        position: 'lower_third'
    },
```

Configuration with all options:

```js
    {
        module: 'MMM-BirdNET-Go',
        position: 'lower_third',
        config: {
            host: 'localhost',
            port: 8080,
            logRaw: false,
            displayTitle: true,
            overrideTitle: '',
            locale: '',
            maxImageHeight: null,
            maxImageWidth: null,
            displayImage: true,
            displayScientificname: true,
            displayDate: true,
            displayTime: true,
            displayConfidence: true
        }
    },
```

### Configuration options

Option|Possible values|Default|Description
------|------|------|-----------
`host`|`string`|`localhost`|IP address or hostname of the BirdNET-Go server
`port`|whole `number` from 1 to 65535|`8080`|Port of the BirdNET-Go server
`logRaw`|`boolean`|`false`|Log raw detection JSON in the server log and browser console
`displayTitle`|`boolean`|`true`|Show the module title
`overrideTitle`|`string`|`""`|Replaces the title text; empty uses `BirdNET-Go Detections`
`locale`|`string`|`""`|Date and time locale, e.g. `de-DE`; if unset or invalid, uses the MagicMirror global `locale`, or the browser default if no valid global locale is set
`maxImageHeight`|non-negative `number` or `null`|`null`|Maximum image height in pixels; `null` leaves it unlimited
`maxImageWidth`|non-negative `number` or `null`|`null`|Maximum image width in pixels; `null` leaves it unlimited
`displayImage`|`boolean`|`true`|Show the bird image when available
`displayScientificname`|`boolean`|`true`|Show the scientific name alongside the common name
`displayDate`|`boolean`|`true`|Show the detection date
`displayTime`|`boolean`|`true`|Show the detection time
`displayConfidence`|`boolean`|`true`|Show the confidence percentage

The connection status is displayed until the first detection arrives.
Connection errors are displayed in red until the stream reconnects.
The latest detection shows the common name, optional scientific name, localized date and time, and a rounded confidence percentage.
When enabled and available, the bird image is shown above the detection text. The browser must be able to reach the image URL, including the configured BirdNET-Go host for relative URLs.
Images retain their aspect ratio and use their natural size unless limited by the image size options.
Invalid locale settings are logged as warnings; the module falls back to the next available locale.
An invalid `port` or image size limit is displayed as an error and prevents the module from connecting until corrected.
Connection and error logs are available in both the MagicMirror server log and the browser console.

## Developer commands

- `npm install` - Install devDependencies like ESLint.
- `node --run lint` - Run linting and formatter checks.
- `node --run lint:fix` - Fix linting and formatter issues.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE.md) file for details.

## Changelog

All notable changes to this project will be documented in the [CHANGELOG.md](CHANGELOG.md) file.
