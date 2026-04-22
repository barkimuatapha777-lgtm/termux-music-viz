const { exec } = require('child_process');
const chalk = require('chalk');

console.log(chalk.bold.cyan('🎤 Testing microphone access...\n'));

// Test if termux-microphone-record works
exec('termux-microphone-record --help', (error, stdout) => {
  if (error) {
    console.log(chalk.red('❌ termux-microphone-record not found'));
    console.log(chalk.yellow('\nPlease install termux-api and grant permissions:'));
    console.log(chalk.cyan('  pkg install termux-api'));
    console.log(chalk.cyan('  Then grant mic permission in Android Settings\n'));
    process.exit(1);
  } else {
    console.log(chalk.green('✅ termux-microphone-record is available\n'));
    
    // Try to record for 2 seconds
    console.log(chalk.gray('Testing recording for 2 seconds...'));
    console.log(chalk.gray('Speak into the microphone now!\n'));
    
    exec('timeout 2 termux-microphone-record -f /sdcard/test.wav', (error) => {
      if (error) {
        console.log(chalk.red('❌ Microphone permission not granted or mic not available'));
        console.log(chalk.yellow('\nPlease grant microphone permission in:'));
        console.log(chalk.cyan('  Android Settings → Apps → Termux → Permissions\n'));
      } else {
        console.log(chalk.green('✅ Recording successful!\n'));
        exec('ls -lh /sdcard/test.wav', (err, stdout) => {
          if (!err) {
            console.log(chalk.green('File created: ' + stdout));
          }
        });
      }
    });
  }
});
