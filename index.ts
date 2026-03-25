import * as core from '@actions/core';
import * as tc from '@actions/tool-cache';
import * as exec from '@actions/exec';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

interface Release {
  tag_name: string;
  assets: Array<{
    name: string;
    browser_download_url: string;
  }>;
}

async function getLatestVersion(): Promise<string> {
  const response = await fetch('https://api.github.com/repos/akarachen/fama/releases/latest');
  if (!response.ok) {
    throw new Error(`Failed to fetch latest release: ${response.statusText}`);
  }
  const release = await response.json() as Release;
  return release.tag_name;
}

function getPlatformInfo(): { target: string; archive: string; binName: string } {
  const platform = os.platform();
  const arch = os.arch();

  let target: string;
  let archive: string;
  let binName: string;

  if (platform === 'linux') {
    if (arch === 'x64') {
      target = 'x86_64-unknown-linux-gnu';
    } else if (arch === 'arm64') {
      target = 'aarch64-unknown-linux-gnu';
    } else {
      throw new Error(`Unsupported architecture: ${arch}`);
    }
    archive = 'tar.gz';
    binName = 'fama';
  } else if (platform === 'darwin') {
    if (arch === 'arm64') {
      target = 'aarch64-apple-darwin';
    } else if (arch === 'x64') {
      // Use x86_64 as fallback for darwin
      target = 'x86_64-apple-darwin';
    } else {
      throw new Error(`Unsupported architecture: ${arch}`);
    }
    archive = 'tar.gz';
    binName = 'fama';
  } else if (platform === 'win32') {
    if (arch === 'x64') {
      target = 'x86_64-pc-windows-gnu';
    } else {
      throw new Error(`Unsupported architecture: ${arch}`);
    }
    archive = 'zip';
    binName = 'fama.exe';
  } else {
    throw new Error(`Unsupported platform: ${platform}`);
  }

  return { target, archive, binName };
}

async function downloadRelease(version: string): Promise<string> {
  const { target, archive } = getPlatformInfo();
  const filename = `fama-${version}-${target}.${archive}`;
  const url = `https://github.com/akarachen/fama/releases/download/${version}/${filename}`;

  core.info(`Downloading fama ${version} from ${url}`);

  const downloadPath = await tc.downloadTool(url);
  return downloadPath;
}

async function extractArchive(archivePath: string): Promise<string> {
  const { archive } = getPlatformInfo();

  if (archive === 'tar.gz') {
    return await tc.extractTar(archivePath);
  } else if (archive === 'zip') {
    return await tc.extractZip(archivePath);
  } else {
    throw new Error(`Unsupported archive format: ${archive}`);
  }
}

async function run(): Promise<void> {
  try {
    let version = core.getInput('version');

    if (version === 'latest') {
      version = await getLatestVersion();
      core.info(`Using latest version: ${version}`);
    }

    // Check if already cached
    let toolPath = tc.find('fama', version);

    if (!toolPath) {
      // Download and extract
      const archivePath = await downloadRelease(version);
      const extractPath = await extractArchive(archivePath);

      // Cache the tool
      toolPath = await tc.cacheDir(extractPath, 'fama', version);
    }

    // Add to PATH
    core.addPath(toolPath);

    // Verify installation
    const { binName } = getPlatformInfo();
    const binPath = path.join(toolPath, binName);

    // Make executable on Unix
    if (os.platform() !== 'win32') {
      await exec.exec('chmod', ['+x', binPath]);
    }

    // Verify it works
    await exec.exec(binPath, ['--help']);

    core.info(`Successfully installed fama ${version}`);
    core.setOutput('version', version);
    core.setOutput('path', toolPath);
  } catch (error) {
    if (error instanceof Error) {
      core.setFailed(error.message);
    } else {
      core.setFailed('An unknown error occurred');
    }
  }
}

run();