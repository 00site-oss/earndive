Static HTML Website Package
===========================

Files included:
- index.html    : Main website. Loads style.css only when install.html is not present.
- style.css     : Stylesheet applied to index.html after installation is completed.
- admin.html    : Admin view. Blocks main website access while install.html exists.
- install.html  : Installer placeholder. Remove/delete this file once installation is complete.

Important note:
Because this uses static HTML/JavaScript without server-side PHP or .htaccess,
run it over a local/web HTTP server (not file://) so fetch('./install.html') works properly,
and keep in mind that client-side HTML/JS checks are UI guards rather than server-enforced security.
