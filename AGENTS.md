# Repository workflow

Use direct pushes to `main` for requested changes. Run the relevant checks and base the push on the latest `origin/main`. Open a pull request only if the owner explicitly asks for one.

Pushes to `main` run the GitHub Actions checks and deploy to GitHub Pages when they pass. For changes intended to go live, verify the deployment and check the public site.
