// Run authorize() once from the editor after the script's permissions change. It changes nothing:
// it touches each Google service the script uses, so all of them are asked for at once.
function authorize() {
  openBook().getName();
  ScriptApp.getProjectTriggers();
  Gmail.Users.getProfile('me');
  MailApp.getRemainingDailyQuota();
  DriveApp.getRootFolder();
  console.log('All permissions granted.');
}
