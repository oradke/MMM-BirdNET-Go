# MMM-BirdNET-Go
*MMM-BirdNET-Go* is a module for [MagicMirror²](https://github.com/MagicMirrorOrg/MagicMirror) that displays detections from BirdNET-Go.

## Screenshot

![Example of MMM-BirdNET-Go](./example_1.png)

## Installation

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
            logRaw: false,
            locale: '',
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
`logRaw`|`boolean`|`false`|Log raw detection JSON in the server log and browser console
`locale`|`string`|`""`|Date and time locale, e.g. `de-DE`; empty uses the browser default
`displayScientificname`|`boolean`|`true`|Show the scientific name alongside the common name
`displayDate`|`boolean`|`true`|Show the detection date
`displayTime`|`boolean`|`true`|Show the detection time
`displayConfidence`|`boolean`|`true`|Show the confidence percentage

Connection errors are displayed in red until the stream reconnects.
The latest detection shows the common name, optional scientific name, localized date and time, and a rounded confidence percentage.
An invalid `locale` is displayed as an error and prevents the module from connecting until corrected.
Connection and error logs are available in both the MagicMirror server log and the browser console.

## Developer commands

- `npm install` - Install devDependencies like ESLint.
- `node --run lint` - Run linting and formatter checks.
- `node --run lint:fix` - Fix linting and formatter issues.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE.md) file for details.

## Changelog

All notable changes to this project will be documented in the [CHANGELOG.md](CHANGELOG.md) file.
