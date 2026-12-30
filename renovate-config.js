module.exports = {
  branchPrefix: 'renovate/',
  repositories: ['agridata-ch/frontend'],
  extends: [
    ':semanticCommitTypeAll(feat)',
    ':dependencyDashboard',
    'helpers:pinGitHubActionDigests',
  ],
  separateMinorPatch: true,
  patch: {
    enabled: false,
  },
  packageRules: [
    {
      matchDatasources: ['npm', 'github-tags'],
      minimumReleaseAge: '180 days',
    },
    {
      // Actions are pinned by SHA, so patch releases only arrive through Renovate.
      matchManagers: ['github-actions'],
      patch: { enabled: true },
    },
  ],
  customManagers: [
    {
      customType: 'regex',
      managerFilePatterns: [String.raw`/^\.github/workflows/renovate_bot\.yml$/`],
      matchStrings: [
        String.raw`renovate-version: (?<currentValue>[^@\s]+)@(?<currentDigest>sha256:[0-9a-f]{64})`,
      ],
      depNameTemplate: 'ghcr.io/renovatebot/renovate',
      datasourceTemplate: 'docker',
    },
  ],
};
