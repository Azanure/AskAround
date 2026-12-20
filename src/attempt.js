// Runs a step that should not stop the following ones. If it fails, the
// warning is added to the list shown to the user.
export async function attempt(step, warning, warnings) {
  try {
    await step();
  } catch (error) {
    console.error(warning, error);
    warnings.push(warning);
  }
}
