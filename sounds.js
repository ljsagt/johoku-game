// Short, dry classroom sounds. The game owns the AudioContext and its mute state.
(() => {
  'use strict';

  const turn = 2 * Math.PI;
  const levels = {
    chalk: .095, door: .145, crunch: .108, stamp: .126, foot: .073,
    whistle: .052, dust: .086, hit: .116, tap: .062, drive: .105, blast: .17,
    rattle: .095, scrape: .083, echo: .046, distant: .032, ledger: .064, drip: .047, breath: .058, scream: .094, hum: .034
  };

  // Each recording has its own noise source, independent of the game's random events.
  function texture(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function create(context, destination = context.destination) {
    const rate = Math.min(context.sampleRate, 48000);
    const samples = seconds => Math.ceil(seconds * rate);
    const cache = new Map(), last = new Map();
    const vary = texture(573);

    function layer(data, at, length, signal) {
      const first = samples(at), n = Math.min(data.length - first, samples(length));
      for (let i = 0; i < n; i++) {
        const fade = Math.min(1, 2400 * i / rate, 320 * (n - i) / rate);
        data[first + i] += signal(i / rate, i / n) * fade;
      }
    }

    function knock(data, at, hz, decay, level) {
      layer(data, at, 6 * decay, t => {
        const a = turn * hz * t;
        return level * Math.exp(-t / decay) *
          (Math.sin(a) + .47 * Math.sin(a * 1.62) + .26 * Math.sin(a * 3.43));
      });
    }

    function brush(data, noise, at, length, low, high, level, attack) {
      let slow = 0, fast = 0;
      const a = 1 - Math.exp(-turn * low / rate), b = 1 - Math.exp(-turn * high / rate);
      layer(data, at, length, (t, u) => {
        const n = noise() * 2 - 1;
        slow += a * (n - slow);
        fast += b * (n - fast);
        return (fast - slow) * Math.min(t / attack, 1) * (1 - u) ** 2 * level;
      });
    }

    function normalize(buffer, level) {
      let peak = 0;
      const tracks = [];
      // Remove the slow pressure shift from many simultaneous leg impacts.
      const cutoff = 1 - Math.exp(-turn * 38 / rate);
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const data = buffer.getChannelData(ch);
        tracks.push(data);
        let mean = 0;
        for (let i = 0; i < data.length; i++) {
          mean += cutoff * (data[i] - mean);
          data[i] -= mean;
          peak = Math.max(peak, Math.abs(data[i]));
        }
      }
      const gain = level / (peak || 1);
      for (const data of tracks) {
        for (let i = 0; i < data.length; i++) data[i] *= gain;
      }
      return buffer;
    }

    function record(cue) {
      const duration = cue === 'blast' ? 1.5 : cue === 'hum' ? 3 : cue === 'breath' || cue === 'scream' ? 1.32 : .42;
      const sound = context.createBuffer(1, samples(duration), rate);
      const d = sound.getChannelData(0);
      const noise = texture(841 + cue.charCodeAt(0) * 97 + cue.length);
      switch (cue) {
        case 'echo':
          // A heavy shoe just behind you. The two wall reflections arrive late.
          for(const [at,level] of [[0,1],[.083,.32],[.164,.12]]){
            knock(d,at,87,.029,.69*level);
            brush(d,noise,at+.018,.202,125,1230,level,.018);
          }
          break;
        case 'distant':
          // Air and a muffled whistle behind the wired glass.
          brush(d,noise,0,.36,510,2060,.72,.076);
          layer(d,.032,.368,(t,u)=>.35*Math.sin(Math.PI*u)**2*
            Math.sin(turn*(1570*t-68*t*t)+.74*Math.sin(turn*27*t)));
          break;
        case 'scream': {
          // A breath breaks into a ragged "waa". Only the lower vowel
          // resonances carry through the door, followed by a short echo.
          const throat=resonance(490,.002),open=resonance(870,.0018),mouth=resonance(1310,.0013);
          let phase=0,jitter=1;
          layer(d,.012,.68,(t,u)=>{
            const widen=Math.min(1,t*9);
            const pitch=164+236*widen+53*Math.sin(5*t)-190*u**4+9*Math.sin(34*t)+6*Math.sin(79*t);
            phase+=pitch*jitter/rate;
            let pulse=(noise()-.5)*.121;
            if(phase>=1){
              phase-=1;jitter=.963+.074*noise();
              pulse+=.39+.87*noise();
            }
            const vowel=(1-.8*widen)*throat(pulse)+widen*open(pulse)+.46*mouth(pulse);
            return Math.min(1,t*24,(1-u)*11)*vowel;
          });
          for(const [lag,gain] of [[.052,.37],[.083,.29],[.164,.16]]){
            const delay=samples(lag);
            for(let i=delay;i<d.length;i++)d[i]+=gain*d[i-delay];
          }
          break;
        }
        case 'ledger':
          // The second cover shuts a fraction of a second after the first.
          for(const [at,level] of [[0,1],[.232,.58]]){
            brush(d,noise,at,.14,360,3720,level,.047);
            knock(d,at+.046,144,.017,level);
          }
          break;
        case 'hum': {
          // The transformer stays on in the ruined corridor. Integer cycles
          // and faded ends keep the looping sound free of clicks.
          let air=0;
          layer(d,0,3,(t,u)=>{
            air+=.033*(noise()*2-1-air);
            const wobble=.84+.12*Math.sin(turn*3*u)+.04*Math.sin(turn*5*u);
            return wobble*(.52*Math.sin(turn*50*t)+.37*Math.sin(turn*100*t)+
              .15*Math.sin(turn*201*t))+.58*air;
          });
          break;
        }
        case 'drip':
          for(const [at,level] of [[0,1],[.061,.24],[.22,.09]]){
            layer(d,at,.14,t=>level*Math.exp(-39*t)*Math.sin(turn*(766*t+3010*t*t)));
            brush(d,noise,at,.068,830,5700,.29*level,.002);
          }
          break;
        case 'breath': {
          let low=0,high=0;
          layer(d,.015,1.28,(t,u)=>{
            const n=noise()*2-1,pressure=Math.sin(Math.PI*u);
            low+=.027*(n-low);high+=(.092+.062*pressure)*(n-high);
            return pressure**2*(high-low)*(.76+.21*Math.sin(t*16.5)+.08*Math.sin(t*49));
          });
          break;
        }
        case 'rattle':
          // A second latch answers from down the passage.
          for(const t of [0,.082,.241]){
            knock(d,t,123,.042,t===0?.75:.38);
            knock(d,t+.006,633,.017,t===0?.24:.11);
          }
          break;
        case 'scrape':
          brush(d,noise,0,.4,150,1150,.56,.09);
          layer(d,0,.39,(t,u)=>.12*Math.sin(Math.PI*u)*Math.sin(turn*(209*t+71*t*t)+.55*Math.sin(89*t)));
          knock(d,.26,117,.039,.43);
          break;
        case 'chalk':
          brush(d, noise, 0, .109, 1400, 8400, .85, .038);
          knock(d, .055, 1120, .007, .49);
          knock(d, .077, 1810, .005, .17);
          break;
        case 'door':
          knock(d, 0, 525, .012, .42);
          brush(d, noise, .012, .21, 130, 1850, .68, .045);
          knock(d, .153, 105, .038, .82);
          knock(d, .16, 344, .017, .48);
          knock(d, .213, 624, .008, .18);
          knock(d, .228, 191, .021, .21);
          brush(d, noise, .15, .11, 460, 4400, .58, .002);
          break;
        case 'crunch':
          brush(d, noise, .01, .266, 130, 1040, 1.32, .019);
          for (let i = 0; i < 17; i++) {
            const at = noise() ** 2 * .205, amount = .25 + noise() * .75;
            brush(d, noise, at, .012 + noise() * .042, 950, 7900, amount, .001);
            knock(d, at, 230 + noise() * 1000, .004, amount * .42);
          }
          break;
        case 'stamp':
          knock(d, 0, 175, .021, 1);
          brush(d, noise, 0, .068, 300, 3900, 1.45, .002);
          knock(d, .084, 525, .012, .38);
          brush(d, noise, .084, .045, 970, 3600, .56, .002);
          break;
        case 'foot':
          knock(d, 0, 116, .016, .85);
          brush(d, noise, .006, .119, 160, 2400, .94, .012);
          knock(d, .049, 178, .014, .55);
          break;
        case 'whistle':
          brush(d, noise, 0, .255, 1600, 7700, .67, .018);
          // One breath, with the irregular flutter of a pea in a referee's whistle.
          layer(d, .014, .184, (t, u) => {
            const air = Math.min(1, t * 58, (1 - u) * 5);
            const flutter = Math.sin(turn * 33 * t + 1.3 * Math.sin(turn * 9 * t));
            const phase = turn * (2310 * t + .28 * Math.exp(-t * 100)) + .9 * flutter;
            return air * (.76 + .22 * flutter) * (Math.sin(phase) + .19 * Math.sin(2.03 * phase));
          });
          break;
        case 'dust':
          brush(d, noise, 0, .267, 170, 2050, 1, .052);
          brush(d, noise, .048, .235, 1250, 4900, .33, .027);
          break;
        case 'hit':
          brush(d, noise, 0, .095, 340, 5800, 1.65, .002);
          layer(d, 0, .14, t => Math.sin(turn * (100 * t - 2.5 * Math.exp(-t * 76))) * Math.exp(-t * 32));
          break;
        case 'blast':
          // Sugar bursts, a low roll echoes off the school, then cubes skip across the bricks.
          brush(d, noise, 0, .13, 880, 8100, 1.5, .001);
          brush(d, noise, .002, .52, 110, 2400, 2.2, .004);
          brush(d, noise, .014, 1.39, 36, 310, 5.8, .027);
          layer(d, 0, .41, t => Math.sin(turn * (47*t - 4.2*Math.exp(-31*t))) * Math.exp(-t*12));
          brush(d, noise, .126, .77, 60, 950, 1.64, .019);
          for (let i=0; i<26; i++) {
            const at = .17 + noise() ** 1.4 * .97;
            const hz = 990 + noise()*1580;
            const level = (.23 + .27*noise()) * (1.34-at);
            knock(d, at, hz, .008, level);
            knock(d, at+.04+noise()*.072, hz*1.07, .006, level*.46);
          }
          break;
        case 'drive':
          // A 3½-inch disk latches, the motor spins up, then the head seeks twice.
          brush(d, noise, 0, .056, 450, 6200, .69, .004);
          knock(d, .036, 327, .013, .72);
          knock(d, .054, 142, .016, .56);
          layer(d, .04, .367, (t, u) => .097 * Math.min(1,t*20,6*(1-u)) *
            Math.sin(turn * (113*t + 1.05*Math.exp(-t*34))));
          for (const at of [.12, .265]) {
            for (let i=0; i<8; i++) {
              const step = at + i*.009;
              knock(d, step, 771-i*9, .003, .16);
              brush(d, noise, step, .008, 600, 4100, .33, .001);
            }
          }
          knock(d, .348, 418, .008, .32);
          break;
        case 'tap':
          knock(d, 0, 750, .006, .8);
          brush(d, noise, 0, .043, 1150, 6500, .93, .001);
          break;
      }
      normalize(sound, levels[cue]);
      if (cue === 'hum') {
        // The high-pass filter above leaves a tiny DC tail. Fade the seam.
        const n = samples(.006);
        for (let i = 0; i < n; i++) {
          d[i] *= i / n;
          d[d.length-1-i] *= i / n;
        }
      }
      return sound;
    }

    // A metal leg and a wooden seat resonate differently as the rubber feet
    // alternately catch and slide over the floorboards.
    function resonance(hz, decay) {
      const angle = turn * hz / rate, r = Math.exp(-1 / (rate * decay));
      const a = 2 * r * Math.cos(angle), b = r * r, k = Math.sin(angle);
      let prev = 0, older = 0;
      return impulse => {
        const now = a * prev - b * older + k * impulse;
        older = prev;
        prev = now;
        return now;
      };
    }

    function chair(id) {
      const noise = texture(49117 + 7951 * id);
      const d = new Float32Array(samples(.61));
      const pitch = .87 + .28 * noise(), length = id ? .26 + .113 * noise() : .408;
      const seat = resonance(222 * pitch, .006), leg = resonance(774 * pitch, .004);
      knock(d, 0, 153 * pitch, .017, .55);
      knock(d, .018, 494 * pitch, .011, .2);
      let slip = 0, friction = 0, squeak = 0;
      layer(d, .026, length, (t, u) => {
        const pressure = Math.sin(Math.PI * u);
        friction += .025 * (noise() * 2 - 1 - friction);
        slip += (43 + 82 * pressure) * (1 + friction) * pitch / rate;
        const release = slip >= 1 ? .35 + .65 * noise() : 0;
        if (release) slip -= 1;
        const grit = (noise() - .5) * .135;
        const force = release + grit;
        // The chair by the window has a worn tip that squeaks on the last floorboard.
        let worn = 0;
        if (id === 0 || id === 3) {
          squeak += turn * 1320 * pitch * (1.17 - .45 * u + friction * .75) / rate;
          const edge = Math.max(0, 1 - Math.abs(u - .71) * 5);
          worn = (id ? .17 : .59) * edge * (Math.sin(squeak) + .24 * Math.sin(squeak * 2.09));
        }
        return pressure * (.38 * seat(force) + .31 * leg(force) + grit + worn);
      });
      brush(d, noise, .038, length, 350, 3800, .45, .065);
      knock(d, length + .03, 124 * pitch, .025, .91);
      knock(d, length + .039, 428 * pitch, .016, .45);
      knock(d, length + .083, 210 * pitch, .014, .41);
      brush(d, noise, length + .027, .084, 470, 4000, .57, .004);
      return d;
    }

    function chairs(count) {
      const solo = count === 1;
      const sound = context.createBuffer(2, samples(solo ? .61 : .98), rate);
      const left = sound.getChannelData(0), right = sound.getChannelData(1);
      if (count === 49) {
        // The window seat heard on graduation day is part of the earlier recording.
        const room = buffer('chairs', 48), seat = buffer('chairs', 1);
        for (let ch = 0; ch < 2; ch++) {
          const mix = sound.getChannelData(ch), part = seat.getChannelData(ch);
          mix.set(room.getChannelData(ch));
          const start = samples(.146);
          for (let i = 0; i < part.length; i++) mix[start + i] += .67 * part[i];
        }
        return sound;
      }
      const noise = texture(1941);
      const voices = Array.from({length: solo ? 1 : 6}, (_, i) => chair(solo ? 0 : i + 1));
      for (let i = 0; i < count; i++) {
        const voice = voices[i % voices.length];
        const start = solo ? 0 : samples(.26 * noise() ** 1.75);
        const pan = solo ? .59 : .055 + .89 * noise();
        const speed = solo ? 1 : .89 + .25 * noise();
        const gain = solo ? 1 : .41 + .56 * noise();
        const l = gain * Math.sqrt(1-pan), r = gain * Math.sqrt(pan);
        for (let j = start, pos = 0; pos < voice.length - 1; j++, pos += speed) {
          const k = Math.floor(pos), v = voice[k] + (voice[k+1] - voice[k]) * (pos-k);
          left[j] += v * l;
          right[j] += v * r;
        }
      }
      // Short reflections from the near windows and the opposite classroom wall.
      const near = samples(.021), far = samples(.036);
      for (let i = far; i < left.length; i++) {
        left[i] += .19 * right[i - near] + .095 * left[i - far];
        right[i] += .16 * left[i - far] + .073 * right[i - near];
      }
      return normalize(sound, solo ? .132 : .159);
    }

    function buffer(cue, count) {
      const key = cue === 'chairs' ? count : cue;
      if (!cache.has(key)) cache.set(key, cue === 'chairs' ? chairs(count) : record(cue));
      return cache.get(key);
    }

    function play(cue, count = 49) {
      if (context.state === 'closed') return;
      if (cue === 'chairs' ? ![1,48,49].includes(count) : !Object.hasOwn(levels, cue)) return;
      const key = cue === 'chairs' ? count : cue;
      // Several opponents can react on exactly the same frame.
      if (context.currentTime - (last.get(key) ?? -1) < .035) return;
      last.set(key, context.currentTime);
      const source = context.createBufferSource();
      source.buffer = buffer(cue, count);
      if (cue !== 'chairs') source.playbackRate.value = .96 + .08 * vary();
      source.connect(destination);
      source.start();
    }

    let room;
    play.hum = active => {
      if (!!room === active || context.state === 'closed') return;
      const t = context.currentTime;
      if (!active) {
        room.fader.gain.setTargetAtTime(0, t, .027);
        room.source.stop(t + .17);
        room = null;
        return;
      }
      const source = context.createBufferSource(), fader = context.createGain();
      source.buffer = buffer('hum');
      source.loop = true;
      fader.gain.value = 0;
      fader.gain.setTargetAtTime(1, t, .12);
      source.connect(fader);
      fader.connect(destination);
      source.start();
      room = {source, fader};
    };
    return play;
  }

  window.JohokuSounds = {create};
})();
