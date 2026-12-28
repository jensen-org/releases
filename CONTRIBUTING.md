# Contributing to Jensen

This repository holds Jensen's builds and the website source, and it's where you report bugs and suggest changes. The app's source isn't published, so there's no app code here to patch.

## Reporting a bug

Open a [bug report](https://github.com/jensen-org/releases/issues/new?template=bug.yml) with your Jensen version, your platform and the smallest steps that reproduce it. Please remove passwords, tokens, private code and personal data first.

If it's a security problem, don't open a public issue. Follow [SECURITY.md](SECURITY.md) instead.

## Suggesting a change

Open a [feature request](https://github.com/jensen-org/releases/issues/new?template=feature.yml).

Ideas, bug reports and design discussion fall under the Feedback section of the [licence](LICENSE.md). The copyright holder can use them freely and without payment, and you keep ownership of anything you wrote yourself.

## Branches

Fork, branch from `develop` and open your pull request against it. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/). `main` is production and only takes `develop`, a `hotfix/` branch or a `release/` branch.

## Submitting code

Code, documentation and configuration contributions come with a licence grant, written out in the Contributions section of [`LICENSE.md`](LICENSE.md). In short, you keep the copyright in your work and grant the copyright holder a perpetual, irrevocable, sublicensable licence to use it under any terms, commercial ones included. Jensen is licensed commercially, so we can't assume your patch comes in under the same terms it goes out, and without the grant we can't ship it.

You give the grant by ticking the box in the pull request template. We don't review, test or merge a pull request until it's ticked, because reading a patch we have no rights to could undermine the copyright holder's claim to have developed similar work independently.

Ticking it also confirms that you wrote the work or have the right to submit it, that your employer has agreed or has no claim to it, and that it holds nothing confidential, copied or under incompatible terms.

If you'd rather not give the grant, open an issue that describes the change. That's often quicker anyway.

## Plugins

The plugin development components are published separately under the MIT licence. A plugin you write is yours to publish, sell and distribute, as long as it doesn't include or redistribute Jensen.

## Licensing questions

You don't need permission to use Jensen at work, including to build products you sell. For resale, redistribution, sublicensing or hosting, use the [licensing form](https://github.com/jensen-org/releases/issues/new?template=licensing.yml).
