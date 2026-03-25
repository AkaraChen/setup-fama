# Setup Fama

A GitHub Action to install [fama](https://github.com/akarachen/fama) - a unified cross-language code formatter.

## Usage

### Basic Usage

```yaml
- name: Setup fama
  uses: akarachen/fama@v1
```

### Specific Version

```yaml
- name: Setup fama
  uses: akarachen/fama@v1
  with:
    version: 'v0.1.0'
```

### Complete Example

```yaml
name: Format

on: [push, pull_request]

jobs:
  format:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup fama
        uses: akarachen/fama@v1

      - name: Format code
        run: fama
```

## Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `version` | Version of fama to install (e.g., `v0.1.0`, `latest`) | No | `latest` |

## Outputs

| Output | Description |
|--------|-------------|
| `version` | The installed version of fama |
| `path` | The path where fama is installed |

## Supported Platforms

- `ubuntu-latest` (x86_64, ARM64)
- `macos-latest` (ARM64, x86_64)
- `windows-latest` (x86_64)

## License

MIT