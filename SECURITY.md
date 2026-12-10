# Security

## Supported versions

Fixes go into the latest release on npm. Upgrade to it to get them.

## Reporting a vulnerability

Report it privately through GitHub: on the repository's **Security** tab, choose **Report a vulnerability**. Please don't open a public issue for it.

Include the version, a page or diagram that shows the problem, and what an attacker could do with it.

The library copies SVG that Mermaid has already rendered and never parses diagram source itself, so most problems with untrusted diagram text belong to [Mermaid's security policy](https://github.com/mermaid-js/mermaid/security/policy) (see its `securityLevel` setting). If you're not sure which project it belongs to, report it here.
