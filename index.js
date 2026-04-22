const { exec } = require('child_process');
const chalk = require('chalk');
const readline = require('readline');

// Create readline interface for better console control
readline.emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);
process.stdin.resume();

// Audio capture and visualization
class MusicVisualizer {
  constructor() {
    this.running = true;
    this.bars = 40;
    this.frames = 0;
  }

  // Capture audio from microphone using sox
  captureAudio() {
    return new Promise((resolve, reject) => {
      // Record 0.05 seconds of audio, analyze frequency
      const cmd = 'sox -t waveaudio -d -n stat 2>&1 trim 0 0.05';
      exec(cmd, (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        // Parse volume levels from sox output
        const volume = this.parseVolume(stderr);
        resolve(volume);
      });
    });
  }

  parseVolume(output) {
    // Extract RMS amplitude from sox output
    const match = output.match(/RMS\s+amplitude:\s+([\d.]+)/);
    if (match) {
      return Math.min(1, parseFloat(match[1]) * 4);
    }
    return 0;
  }

  // Create visual bars based on volume
  drawBars(volume) {
    const barCount = Math.floor(volume * this.bars);
    const bars = '█'.repeat(barCount) + '░'.repeat(this.bars - barCount);
    
    // Color based on volume
    let color;
    if (volume < 0.3) color = chalk.green;
    else if (volume < 0.7) color = chalk.yellow;
    else color = chalk.red;
    
    return color(bars);
  }

  // Create waveform display
  drawWaveform(volume) {
    const width = 50;
    const height = 5;
    const wave = [];
    
    for (let i = 0; i < width; i++) {
      const phase = (this.frames + i) * 0.2;
      const amplitude = volume * height;
      const value = Math.sin(phase) * amplitude;
      const y = Math.floor((value + height) / 2);
      wave.push(y);
    }
    
    let output = '';
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        if (wave[col] === row) {
          output += chalk.cyan('●');
        } else {
          output += ' ';
        }
      }
      output += '\n';
    }
    return output;
  }

  // Show VU meter
  drawVUMeter(volume) {
    const segments = 20;
    const active = Math.floor(volume * segments);
    let meter = '[';
    
    for (let i = 0; i < segments; i++) {
      if (i < active) {
        if (i < segments * 0.3) meter += chalk.green('█');
        else if (i < segments * 0.7) meter += chalk.yellow('█');
        else meter += chalk.red('█');
      } else {
        meter += '░';
      }
    }
    meter += ']';
    
    return meter;
  }

  // Clear screen and move cursor to top
  clearScreen() {
    console.clear();
    // Alternative: console.log('\x1b[2J\x1b[H');
  }

  // Main visualization loop
  async start() {
    console.log(chalk.bold.cyan('\n🎵 Termux Music Visualizer 🎵\n'));
    console.log(chalk.gray('Press ' + chalk.white('Ctrl+C') + ' to exit\n'));
    
    // Wait a moment for user to see instructions
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    while (this.running) {
      try {
        const volume = await this.captureAudio();
        
        this.clearScreen();
        
        // Header
        console.log(chalk.bold.cyan('🎵 Music Visualizer\n'));
        
        // VU Meter
        console.log('  VU Meter:  ' + this.drawVUMeter(volume));
        console.log('');
        
        // Bar graph
        console.log('  Bar Graph: ' + this.drawBars(volume));
        console.log('');
        
        // Waveform
        console.log('  Waveform:  ');
        console.log(this.drawWaveform(volume));
        
        // Stats
        console.log(chalk.gray('\n  Volume: ' + Math.floor(volume * 100) + '%'));
        console.log(chalk.gray('  Press ' + chalk.white('q') + ' to quit\n'));
        
        this.frames++;
        
      } catch (error) {
        if (error.message.includes('sox')) {
          console.error(chalk.red('\n❌ Error: sox not found. Please run: pkg install sox'));
          this.running = false;
        } else {
          console.error(chalk.red('\n❌ Error capturing audio:'), error.message);
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    }
  }
}

// Handle keyboard input
process.stdin.on('keypress', (str, key) => {
  if (key.ctrl && key.name === 'c') {
    console.clear();
    console.log(chalk.green('\n👋 Goodbye!\n'));
    process.exit();
  }
  if (str === 'q') {
    console.clear();
    console.log(chalk.green('\n👋 Goodbye!\n'));
    process.exit();
  }
});

// Check if microphone is available
async function checkMicrophone() {
  return new Promise((resolve) => {
    exec('termux-microphone-record --help', (error) => {
      if (error) {
        console.log(chalk.yellow('\n⚠️  Note: Using sox for audio capture'));
        console.log(chalk.yellow('Make sure to grant microphone permission in:\n'));
        console.log(chalk.cyan('  Android Settings → Apps → Termux → Permissions → Microphone\n'));
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
}

// Main function
async function main() {
  console.clear();
  console.log(chalk.bold.cyan('\n🎵 Terminal Music Visualizer for Termux 🎵\n'));
  
  const hasTermuxApi = await checkMicrophone();
  
  if (!hasTermuxApi) {
    console.log(chalk.gray('Using sox for audio processing...\n'));
  }
  
  const visualizer = new MusicVisualizer();
  await visualizer.start();
}

// Run the visualizer
main().catch(console.error);
