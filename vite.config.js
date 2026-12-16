import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync, mkdirSync } from 'node:fs';

const deploymentFiles = ['.htaccess', 'robots.txt', 'sitemap.xml', 'infinitepay-webhook.php', 'headspa.jpg', 'logo.png'];

function copyDeploymentFiles() {
  return {
    name: 'copy-deployment-files',
    writeBundle(options) {
      const outputDirectory = resolve(__dirname, options.dir || 'dist');
      const apiDirectory = resolve(outputDirectory, 'api');

      mkdirSync(apiDirectory, { recursive: true });

      deploymentFiles.forEach((fileName) => {
        copyFileSync(resolve(__dirname, fileName), resolve(outputDirectory, fileName));
      });

      ['create-checkout.php', 'voucher-common.php', 'voucher-status.php', 'voucher-redeem.php'].forEach(fileName => {
        copyFileSync(resolve(__dirname, 'api', fileName), resolve(apiDirectory, fileName));
      });
    }
  };
}

export default defineConfig({
  plugins: [copyDeploymentFiles()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        gallery: resolve(__dirname, 'galeria.html'),
        admin: resolve(__dirname, 'admin.html'),
        voucher: resolve(__dirname, 'voucher.html'),
        policy: resolve(__dirname, 'politica-de-compra.html')
      }
    },
    minify: 'esbuild',
    cssMinify: true
  },
  server: {
    port: 3000,
    open: true
  }
});
