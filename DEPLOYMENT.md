# Empire Freight Deployment Guide

## Hosting Requirements

- PHP 8.0 or newer
- Writable folders:
  - `storage/`
  - `uploads/`
- Apache hosting with `.htaccess` support recommended

## Before Uploading

1. Open `api/config.php`
2. Change:
   - `admin_username`
   - `admin_password`
3. Keep `storage/` and `uploads/` in the project

## Upload To Shared Hosting

1. Open your hosting file manager or FTP account
2. Upload the whole project into your web root:
   - usually `public_html/`
3. Make sure these folders are writable:
   - `storage`
   - `uploads`
4. Visit your domain:
   - `https://yourdomain.com/`
5. Open admin:
   - `https://yourdomain.com/admin.html`

## Recommended Cleanup Before Going Live

- Delete local-only files if not needed:
  - `start-php-server.bat`
  - `BACKEND-SETUP.txt`
  - `php-server.log`
  - `php-server-error.log`
- Replace the default admin password in `api/config.php`
- Use HTTPS on the final domain

## Notes

- The app uses file-based JSON storage, so no database is required.
- If your host blocks writing to `storage/` or `uploads/`, update folder permissions in cPanel or your file manager.
- Uploaded shipment documents are stored in `uploads/` and linked automatically in tracking results.
