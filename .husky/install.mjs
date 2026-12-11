// Installs the Git hooks for local development only. CI and deploy builds (such as Vercel) have no use for
// Git hooks and may install without devDependencies, so the install is skipped there instead of failing the build.

const isContinuousIntegration = Boolean(process.env.CI) || Boolean(process.env.VERCEL);
const isProductionInstall = process.env.NODE_ENV === "production";

if (isContinuousIntegration || isProductionInstall) {
  process.exit(0);
}

try {
  const { default: installHusky } = await import("husky");
  const message = installHusky();
  if (message) console.log(message);
} catch (error) {
  // Husky is a devDependency; when it is missing there are simply no hooks to install.
  if (error?.code === "ERR_MODULE_NOT_FOUND") process.exit(0);
  throw error;
}
