// Original instrumental score. Durations in the parts are eighth notes.
// "-" holds the preceding note and "." leaves space for the other players.
(() => {
  'use strict';

  const titles = {
    title:'始業前の光', explore:'放課後の窓', battle:'予鈴まで逃げ切れ',
    final:'最後の点呼', festival:'模擬店通り', arcade:'百円玉の宇宙', graduation:'六年分の帰り道'
  };

  function cue(view, fight, stage, errand, year, memory) {
    if (fight) return stage?.kind === 'turf' ? 'final' : 'battle';
    if (errand && year === 6) return null;
    if (view === 'memory' && memory?.battle) return 'battle';
    if (view === 'title' || view === 'album') return 'title';
    if (view === 'preparation' || view === 'festival') return 'festival';
    if (view === 'graduation' || view === 'ending') return 'graduation';
    if (view === 'arcade') return 'arcade';
    return 'explore';
  }

  const pitch = s => 12 * (1 + Number(s.at(-1))) + 'C D EF G A B'.indexOf(s[0]) + (s[1] === '#' ? 1 : 0);
  // Bass followed by four inner voices. Stay close to common tones between chords.
  const chords = {
    G:'G2 D3 B3 D4 G4', G9:'G2 D3 A3 B3 D4', GB:'B2 G3 B3 D4 G4',
    Em:'E2 B2 G3 B3 E4', Em7:'E2 G3 B3 D4 G4', C:'C2 G3 C4 E4 G4',
    C9:'C2 G3 C4 D4 E4', CM:'C2 G3 B3 E4 G4',
    Am:'A2 E3 A3 C4 E4', Am7:'A2 G3 A3 C4 E4', Bm:'B2 F#3 B3 D4 F#4',
    B7:'B2 F#3 A3 D#4 F#4', D:'D2 A3 D4 F#4 A4', DF:'F#2 A3 D4 F#4 A4',
    Ds:'D2 A3 C4 D4 G4', D7:'D2 A3 C4 D4 F#4', D9:'D2 A3 D4 E4 F#4',
    F:'F2 C3 A3 C4 F4', FM:'F2 A3 C4 E4 A4',
    A7:'A2 G3 A3 C#4 E4', E7:'E2 G#3 B3 D4 E4', Dm:'D2 A3 C4 D4 F4',
    G7:'G2 F3 B3 D4 G4', C6:'C2 G3 A3 C4 E4', AmE:'E2 A3 C4 E4 A4',
    Es:'E2 A3 B3 D4 E4', GM:'G2 F#3 B3 D4 G4'
  };
  for (const k in chords) chords[k] = chords[k].split(' ').map(pitch);

  function score(bpm, beats, progression, melody) {
    const harmony = progression.split(' ').map(key => chords[key]);
    const lines = melody.split('|').map(bar => bar.trim().split(/\s+/));
    if (lines.length !== harmony.length || lines.some(line => line.length !== beats * 2) || harmony.includes(undefined))
      throw Error('Check the meter or chord in the score');
    return {bpm, beats, harmony, lines};
  }

  const scores = {
    title:score(76, 3, 'Em7 CM G9 D9 Em7 Am7 Ds D7',
      'E5 - B4 D5 - - | G5 - - E5 D5 B4 | A4 - B4 - D5 - | F#5 - - - . A4 |'+
      'B4 E5 - - D5 G4 | C5 - - B4 A4 E4 | G4 - A4 - C5 - | A4 - - - . D5'),
    explore:score(88, 4,
      'G9 DF Em7 Bm C GB Am7 D7 G CM Bm Em7 Am7 GB C9 D '+
      'Em7 Bm CM G9 Am7 Em F Ds G9 DF Em7 D C9 GB Am7 D7',
      'B4 - D5 - - A4 G4 A4 | F#4 - - A4 D5 - . D5 | E5 - B4 D5 - - G4 A4 | B4 - - - . F#4 G4 A4 |'+
      'G4 - E5 - D5 C5 - B4 | D5 - G4 - - B4 A4 G4 | E4 - G4 A4 C5 - B4 A4 | A4 - - - . D4 F#4 A4 |'+
      'G4 B4 - D5 - - B4 G4 | E4 - G4 B4 - - A4 G4 | F#4 - D5 - C5 B4 - A4 | B4 - - - . G4 B4 D5 |'+
      'E5 - - C5 B4 A4 - G4 | D5 - B4 - G4 - B4 D5 | C5 - G4 A4 E5 - D5 C5 | A4 - - - - . B4 D5 |'+
      'E5 - B4 D5 - - G5 - | F#5 - - D5 B4 - . A4 | G4 - C5 - B4 D5 E5 - | D5 - - - B4 A4 - G4 |'+
      'C5 - A4 C5 E5 - - G5 | B4 - - A4 G4 - E4 - | A4 - C5 - - G4 A4 C5 | D5 - - - . A4 D5 E5 |'+
      'G5 - - F#5 D5 - A4 B4 | A4 - D5 - C5 A4 - F#4 | G4 - E5 D5 - B4 G4 B4 | A4 - - D5 - - . A4 |'+
      'G4 - C5 D5 E5 - C5 B4 | D5 - - G4 B4 - A4 G4 | E4 - A4 - C5 - B4 A4 | F#4 - - E4 D4 - . D5'),
    battle:score(146, 4, 'Em Em C D Em G Am B7 Em D C B7 Am G B7 B7',
      'E4 B4 - E5 - . D5 B4 | G4 - . E4 F#4 G4 B4 - | C5 - G4 C5 - E5 D5 C5 | A4 - - . F#4 A4 D5 - |'+
      'B4 - E5 F#5 G5 - . B4 | D5 - G4 - A4 B4 D5 - | E5 - C5 B4 A4 - E4 F#4 | D#4 - B4 - . F#4 A4 B4 |'+
      'E5 - . B4 D5 E5 - G5 | F#5 - D5 A4 - . D5 - | E5 G5 - E5 - C5 G4 - | B4 - F#4 D#4 - - . B3 |'+
      'E4 A4 - C5 - A4 C5 E5 | D5 - B4 D5 - G5 - D5 | F#5 - - D#5 B4 - A4 F#4 | B4 - . A4 F#4 D#4 B3 -'),
    final:score(118, 4, 'Am Am F E7 Am G F Es Dm AmE F G7 Dm F E7 E7',
      'A3 - E4 A4 - - . E4 | C5 - - B4 A4 E4 C4 - | F4 - C5 - - A4 F4 G4 | G#4 - - - B4 - . E4 |'+
      'A4 - E5 C5 - - B4 A4 | D5 - - B4 G4 D4 - G4 | F4 A4 - C5 F5 - E5 C5 | B4 - - - - . A4 B4 |'+
      'D5 - - A4 F4 - D4 A4 | C5 - . E5 - - C5 B4 | A4 - C5 D5 - C5 F5 - | G5 - - D5 - B4 G4 D4 |'+
      'A4 F4 - D4 - A4 C5 D5 | F5 - C5 A4 - - G4 F4 | G#4 - - B4 E5 - - D5 | B4 - G#4 E4 - . B3 E4'),
    festival:score(114, 4, 'C6 A7 Dm G7 Em7 A7 Dm G7 FM G7 Em7 A7 Dm G7 C6 G7',
      '. G4 C5 - E5 - D5 C5 | E5 - . C#5 - A4 G4 E4 | F4 A4 - C5 - E5 F5 - | D5 - B4 G4 - . D4 F4 |'+
      'G4 B4 - D5 - . B4 G4 | A4 C#5 E5 - G5 - E5 C#5 | F5 - . D5 - F4 A4 C5 | B4 - - . G4 B4 C5 D5 |'+
      'E5 - C5 A4 - G4 A4 C5 | D5 - . G4 F4 G4 B4 - | D5 - E5 - B4 G4 - E4 | A4 - C#5 E5 - G5 F5 E5 |'+
      'D5 - A4 D5 - C5 A4 F4 | B4 D5 - F5 - E5 D5 B4 | C5 - - G4 E4 G4 - A4 | B4 - . A4 G4 - D4 -'),
    arcade:score(156, 4, 'Am F G Em Am F G E7 C G Dm Am F Dm E7 E7',
      'A4 C5 E5 - A5 E5 C5 E5 | F5 - C5 A4 G4 A4 C5 - | B4 D5 - G5 - D5 B4 G4 | E4 G4 B4 - G4 B4 E5 G5 |'+
      'A5 - E5 A5 - E5 C5 - | F5 C5 A4 - F4 G4 A4 C5 | D5 - G5 D5 B4 - D5 B4 | E5 - . B4 G#4 B4 - E4 |'+
      'G4 C5 E5 G5 - C5 E5 - | D5 - B4 G4 B4 D5 G5 - | A5 - F5 D5 F5 - A4 C5 | E5 - C5 - . E4 A4 C5 |'+
      'F5 E5 - C5 A4 - F4 A4 | D5 F5 - D5 A4 C5 D5 - | B4 - G#4 B4 E5 - D5 B4 | G#4 - E4 - B4 G#4 E4 -'),
    graduation:score(70, 3, 'CM G9 Am7 Em7 C GB Am7 D7 Em7 CM G9 B7 C9 D7 G GM',
      'E5 - B4 D5 - - | G5 - - E5 D5 B4 | C5 - - A4 E4 G4 | B4 - - - . B4 |'+
      'G4 - E5 - D5 C5 | D5 - - B4 A4 G4 | E4 - G4 A4 C5 - | F#4 - - - . A4 |'+
      'B4 - G5 - F#5 E5 | E5 - D5 - C5 B4 | A4 - B4 - D5 - | D#5 - - F#4 B4 D#5 |'+
      'E5 - - D5 C5 G4 | A4 - D5 - A4 F#4 | G4 - - - . D4 | B3 - - - - .')
  };

  // Timbres share a small wavetable. The upper partials of a struck note die
  // first. Two very slightly different oscillators make the bowed parts breathe.
  const rate = 24000, cycle = 4096, mask = cycle - 1;
  const sine = Float32Array.from({length:cycle}, (_,i) => Math.sin(i * 2 * Math.PI / cycle));
  function instrument(attack, release, decay, spread, harmonics) {
    const wave = new Float32Array(cycle);
    for (let i=0; i<cycle; i++)
      for (let k=0; k<harmonics.length; k++) wave[i] += harmonics[k]*sine[i*(k+1) & mask];
    return {attack, release, decay, spread, wave};
  }
  const voices = {
    piano:instrument(.003, .72, 1.85, .0023, [.72,.42,.23,.13,.089,.11,.13,.08,.02,.045,.06,.04]),
    bell:instrument(.005, .89, 2.21, .001, [.86,.08,.025,.11,0,.04]),
    reed:instrument(.079, .21, .41, .0026, [.64,.195,.224,.087,.026,.018,.019,.008]),
    horn:instrument(.063, .19, .31, .0038, [.71,.4,.21,.115,.07,.045,.025,.015]),
    bow:instrument(.165, .42, .12, .0049, [.72,.42,.28,.18,.15,.14,.065,.1,.035,.044]),
    spiccato:instrument(.013, .125, 2.1, .0031, [.8,.41,.31,.25,.24,.18,.14,.14,.045,.08]),
    bass:instrument(.011, .18, 1.15, .0006, [.92,.42,.15,.086,.032,.022]),
    pulse:instrument(.003, .045, .5, 0, [.77,0,.26,0,.15,0,.11,0,.082,0,.06]),
    pixel:instrument(.005, .08, 2, 0, [.62,.47,.19,0,.16,.115,.09,0,.07])
  };

  function drum(kind, seconds) {
    const data = new Float32Array(Math.round(rate * seconds));
    let seed=243, phase=0, low=0, env=1, bend=1;
    const decay=Math.exp(-6/data.length), drop=Math.exp(-1/(rate*.025));
    const freq = {kick:58, tom:107, rim:189, tick:0}[kind];
    for (let i=0; i<data.length; i++) {
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      const noise = seed/2147483648-1;
      low += .58*(noise-low);
      phase += cycle/rate*(freq + bend*(kind==='kick' ? 132 : 52));
      const head = sine[phase & mask] + .22*sine[phase*1.58 & mask];
      let hit;
      if (kind === 'tick') hit = noise-low;
      else if (kind === 'rim') hit = .58*head*env + (noise-.56*low)*.86;
      else hit = head + .18*bend*noise;
      data[i] = hit*env*Math.min(1,i/29);
      env*=decay;
      bend*=drop;
    }
    return data;
  }
  const drums = {kick:drum('kick',.41),tom:drum('tom',.50),rim:drum('rim',.29),tick:drum('tick',.123)};

  // A bar is mixed only when it comes into earshot. Keep releases and room
  // reflections in the next bar, including the last-to-first loop boundary.
  function render(id, firstBar=0) {
    const {bpm, beats, harmony, lines} = scores[id];
    const unit = 30 / bpm * rate, frames = Math.round(2*beats*unit);
    const block = () => new Float32Array(frames+rate);
    let left=block(), right=block(), bar=firstBar;
    const room=[821,1181,1717,2293].map(n=>new Float32Array(n));
    let a=0,b=0,d=0,e=0,w=0,x=0,y=0,z=0;
    const gain={title:1,explore:1,battle:.665,final:.64,festival:.91,arcade:.74,graduation:1.02}[id];

    function note(voice, pitch, time, length, velocity, pan=0) {
      const {attack,release,decay,spread,wave} = voices[voice];
      const step = cycle*440/rate * 2**((pitch-69)/12);
      const jitter=(pitch*13+Math.round(time*41)+bar*17)%23;
      const start=Math.round(time*unit)+(id==='arcade' ? 0 : jitter*12), hold=Math.round(length*unit);
      const duration = Math.min(hold+Math.round(release*rate),left.length-start);
      const level=.109*velocity*(.955+jitter*.004);
      const L=level*Math.sqrt(1-pan), R=level*Math.sqrt(1+pan);
      const rise=1/Math.min(.7*hold,attack*rate), fall=1/(release*rate);
      const damp=Math.exp(-decay/rate), fade=Math.exp(-3.5/rate);
      const breath=voice==='reed'||voice==='bow'||voice==='horn';
      const keys=voice==='piano'||voice==='bell';
      const fast=Math.exp(-12/rate), ring=voice==='piano' ? 3.008 : 2.707;
      let x=0,y=0,amp=1,bright=1,hammer=1,mod=pitch*137;
      for(let i=0;i<duration;i++){
        const t=start+i;
        let v=.57*wave[x & mask]+.43*wave[y & mask];
        if (breath) {
          const vibrato=(1-bright)*sine[mod & mask];
          const drift=.0034*vibrato-.006*hammer;
          x+=step*(1+drift);
          y+=step*(1+spread-drift*.63);
          mod+=cycle/rate*(4.45+(pitch+jitter)%7*.16);
          v*=.94-.26*hammer+.095*vibrato;
        } else {
          if (keys) {
            // Two strings, a short felt strike and a slightly stretched partial.
            const body=.50*sine[x & mask]+.33*sine[y & mask]+.28*sine[2*y & mask];
            v=v*hammer+body*(1-hammer)+bright*(.21*sine[x*ring & mask]+.1*sine[5.046*y & mask]);
          } else v=sine[x & mask]*(1-bright)*.72+bright*v;
          x+=step;
          y+=step*(1+spread);
        }
        const tail=i<hold ? 1 : 1-(i-hold)*fall;
        const sample=v*amp*Math.min(1,i*rise)*tail*tail;
        left[t]+=sample*L;
        right[t]+=sample*R;
        amp*=damp;
        bright*=fade;
        hammer*=fast;
      }
    }

    function hit(kind, time, velocity, pan=0) {
      const drum=drums[kind], start=Math.round(time*unit);
      const L=.112*velocity*Math.sqrt(1-pan), R=.112*velocity*Math.sqrt(1+pan);
      for(let i=0;i<drum.length;i++){
        left[start+i]+=L*drum[i];
        right[start+i]+=R*drum[i];
      }
    }

    function next() {
      arrange(id,bar,lines[bar],harmony[bar],note,hit);
      const l=left.subarray(0,frames), r=right.subarray(0,frames);
      const tailL=left.subarray(frames), tailR=right.subarray(frames);
      left=block();
      right=block();
      left.set(tailL);
      right.set(tailR);
      // Four crossed delays diffuse sustained notes, without a reverb asset.
      const send=id==='arcade' ? .048 : .193, feedback=id==='arcade' ? .12 : .34;
      const [r1,r2,r3,r4]=room;
      for(let i=0;i<frames;i++){
        w+=.66*(r1[a]-w);
        x+=.61*(r2[b]-x);
        y+=.57*(r3[d]-y);
        z+=.49*(r4[e]-z);
        r1[a]=l[i]+feedback*(w+x+y+z);
        r2[b]=r[i]+feedback*(w-x+y-z);
        r3[d]=l[i]+feedback*(w+x-y-z);
        r4[e]=r[i]+feedback*(w-x-y+z);
        l[i]=gain*(l[i]+send*(x+y));
        r[i]=gain*(r[i]+send*(w-z));
        if(++a===r1.length)a=0;
        if(++b===r2.length)b=0;
        if(++d===r3.length)d=0;
        if(++e===r4.length)e=0;
      }
      bar=(bar+1)%harmony.length;
      return [l,r];
    }
    return {next,rate,bars:harmony.length};
  }

  function arrange(id, bar, line, c, note, hit) {
    const odd = bar%2, fourth = bar%4===3, fill = bar%8===7;
    const final = id==='final', fast = final || id==='battle';
    const middle = bar>=16 && bar<24;
    let lead = 'piano';
    if (id==='explore') lead = bar<8 ? 'reed' : bar<16 ? 'piano' : middle ? 'horn' : 'reed';
    if (fast) lead = 'horn';
    if (id==='arcade') lead = 'pulse';
    if (id==='festival') lead = bar<8 ? 'piano' : 'reed';
    if (id==='graduation' && bar>=8) lead = 'reed';

    for (let i=0; i<line.length; i++) {
      if (line[i]==='.' || line[i]==='-') continue;
      const key=pitch(line[i]);
      let n=1;
      while (line[i+n]==='-') n++;
      const at=i+(id==='festival' && i%2 ? .17 : 0);
      const volume=(i%2 ? .54 : .63) + (n>1 ? .048 : 0);
      note(lead,key,at,n*(fast ? .81 : .94),volume,.08);
      if (fast && (i===0||n>1)) note('spiccato',key-12,i,n*.78,.46,-.33);
      if (id==='explore' && bar>=24 && n>1) note('piano',key,.025+i,n,.32,-.26);
      if (id==='title' && i===0) note('bell',key+12,0,2,.23,.35);
      if (id==='arcade' && i<6) note('pixel',key,i+1.5,n*.58,.19,-.55);
    }

    function strings(length, velocity) {
      for(const k of [1,2,3,4]) note('bow',c[k],k*.027,length-.18,velocity,k%2 ? .59 : -.54);
    }
    function keys(pattern, velocity, spacing=1) {
      pattern.forEach((k,i)=>{
        if (k) note('piano',c[k],i*spacing+.035,1.63*spacing,velocity*(i%2 ? .73 : 1),k%2 ? -.37 : .39);
      });
    }

    if (id==='title' || id==='graduation') {
      note('piano',c[0]+12,0,4,.5,-.37);
      keys(odd ? [0,2,4,3,2,1] : [0,1,2,3,0,4],.28);
      if (id==='title'||bar>=4) strings(6,bar===15 ? .092 : .152);
      if (id==='graduation' && bar>=4) note('bow',c[0],0,5.91,.38,.15);
      if (id==='graduation' && (bar===0||bar===14)) note('bell',pitch(line[0])+12,0,3,.22,.41);
    } else if (id==='explore') {
      note('bass',c[0],0,3.9,.55);
      note('bass',odd ? c[0]+12 : c[0]+7,4,fourth ? 2 : 3.35,.36,-.13);
      if (fourth) note('piano',c[0]+12,6.14,1.7,.29,-.22);
      if (middle) keys([1,2,3,2,1,3,4,3],.245);
      else if (bar<8 || bar>=24) keys(odd ? [0,2,4,3,0,1,2,0] : [1,0,3,4,2,0,3,2],.27);
      else keys([1,3,2,4],.225,2);
      if (bar>=4 && bar<31) strings(8,middle ? .16 : .125);
      if ((bar>=8 && bar<16) || bar>=24) {
        note('reed',c[2],.05,3.47,.248,-.51);
        note('reed',c[odd ? 1 : 3],4.12,3.3,.24,-.43);
      }
      if (bar%8===0) note('bell',c[3]+12,.08,2.1,.165,.47);
      if (middle) {hit('tom',0,.26);hit('rim',4,.113,-.2);}
    } else if (fast) {
      // 3+3+2 in the chase. The last duel answers with a low half-time march.
      const accent=final ? [0,2.5,4,6] : [0,3,6];
      for(let i=0;i<8;i++){
        const strong=accent.includes(i);
        note('spiccato',c[strong ? 1 : 2+(i+odd)%2],i,.6,strong ? .53 : .34,odd ? .48 : -.48);
        if (strong || !final) note('bass',c[0]+(strong ? 0 : 12),i,final ? 1.6 : .68,strong ? .69 : .36);
        hit('tick',i,strong ? .247 : .13,i%2 ? .42 : -.27);
        if (!final && i%2) hit('tick',i+.5,.09,.31);
      }
      if (final) {
        strings(8,.15);
        note('bow',c[0],.04,7.9,.37,.04);
        for(const t of [0,2.5,4,6]) hit('tom',t,t===0 ? .82 : .62,t%2 ? -.31 : .29);
      }
      for(const t of accent) hit('kick',t,t===0 ? .87 : .68);
      for(const t of final ? [4] : [2,6]){
        hit('rim',t-.062,.25,-.36);
        hit('rim',t,.62,.13);
      }
      if (fourth) for(const t of fill ? [4.5,5,5.5,6,6.5,7,7.5] : [5,5.5,7.5]) hit('tom',t,.35+t*.047,(t-6)*.34);
      if (bar>=8 && !final) for(const t of [0,3,6]) note('piano',c[4]+12,t,.64,.33,.47);
    } else if (id==='festival') {
      note('bass',c[0],0,2.6,.55);
      note('bass',c[0]+7,3.16,.69,.35);
      note('bass',c[0]+12,4,2.6,.43);
      for (const t of odd ? [1.16,4,6] : [0,3.16,5.16])
        for(const k of [1,2,3,4]) note('piano',c[k],t+.015*k,.72,.215,k%2 ? .46 : -.43);
      for (const t of [0,2,3.16,4,6,7.16]) hit('tick',t,t%2 ? .135 : .18,.36);
      for (const t of [2,6]) hit('rim',t,.295,-.34);
      hit('kick',0,.46);
      hit('kick',4,.31);
      if (fourth) hit('tom',7.16,.34);
    } else {
      for(let i=0;i<16;i++){
        note('pixel',c[1+i%4]+12,i/2,.295,.155,i%2 ? .49 : -.51);
        if(i%2===0)note('pulse',c[0]+(i%4 ? 12 : 0),i/2,.69,.36);
        if(i%4===0)hit(i%8 ? 'rim' : 'kick',i/2,.44);
        if(i%2===1)hit('tick',i/2,.15);
      }
    }
  }

  function create(context) {
    const volumeBus=context.createGain(), focus=context.createGain();
    focus.connect(volumeBus);
    volumeBus.connect(context.destination);
    let current=null, localBuffer=null, localLevel=1, position=0, timer=null;

    function volume(percent) {
      volumeBus.gain.setTargetAtTime(percent/100,context.currentTime,.017);
    }
    function duck() {
      const t=context.currentTime;
      focus.gain.cancelScheduledValues(t);
      focus.gain.setTargetAtTime(.09,t,.012);
      focus.gain.setTargetAtTime(1,t+1.08,.23);
    }

    function stop(fade) {
      if (!current) return;
      const {name,from,start,duration,bus,sources}=current;
      clearTimeout(timer);
      const t=context.currentTime;
      if (name==='explore') position=(from+Math.max(0,t-start))%duration;
      bus.gain.setTargetAtTime(0,t,fade/5);
      for (const source of sources) source.stop(t+fade);
      current=null;
    }

    function play(name) {
      if (name===(current?.name??null)) return;
      const combat=name==='battle' || name==='final';
      const fade=!name ? .055 : combat ? .19 : .52;
      stop(fade);
      if (!name) return;
      const local=name==='explore' && localBuffer;
      const from=name==='explore' ? position : 0;
      const bus=context.createGain(), sources=new Set();
      bus.gain.value=0;
      bus.connect(focus);
      const deck=current={name,bus,sources,from};
      function start(buffer,at,offset,loop) {
        const node=context.createBufferSource();
        node.buffer=buffer;
        node.loop=loop;
        sources.add(node);
        node.onended=()=>{
          sources.delete(node);
          node.disconnect();
          if (!sources.size && current!==deck) bus.disconnect();
        };
        node.connect(bus);
        node.start(at,offset);
      }
      if (local) {
        deck.start=context.currentTime;
        deck.duration=local.duration;
        bus.gain.setTargetAtTime(localLevel,deck.start,fade/4);
        start(local,deck.start,from,true);
        return;
      }

      // Use the audio clock. The visual frame rate and slow map loads must
      // not set the tempo. At most two bars are queued for the current cue.
      const {beats,bpm,harmony}=scores[name];
      const span=Math.round(rate*beats*60/bpm)/rate;
      const part=render(name,Math.floor(from/span)%harmony.length);
      deck.duration=span*part.bars;
      let next=0, offset=from%span;
      function queue() {
        if (current!==deck) return;
        // The saved position may be only milliseconds before a bar line.
        while (next-context.currentTime<=.65) {
          const [l,r]=part.next(), buffer=context.createBuffer(2,l.length,rate);
          buffer.getChannelData(0).set(l);
          buffer.getChannelData(1).set(r);
          if (!next) {
            deck.start=next=context.currentTime;
            bus.gain.setTargetAtTime(1,next,fade/5);
          }
          // If a long frame exhausted the queue, the silence was not music.
          const late=Math.max(0,context.currentTime-next);
          deck.start+=late;
          next+=late;
          start(buffer,next,offset,false);
          next+=buffer.duration-offset;
          offset=0;
        }
        timer=setTimeout(queue,Math.max(15,(next-context.currentTime-.62)*1000));
      }
      queue();
    }

    function local(buffer) {
      const walking=current?.name==='explore';
      if (walking) stop(.22);
      localBuffer=buffer;
      if (buffer) {
        // Sample a small fraction once to match the score's RMS. Only attenuate.
        let power=0, count=0;
        for (let channel=0;channel<buffer.numberOfChannels;channel++) {
          const data=buffer.getChannelData(channel);
          for (let i=0;i<data.length;i+=127) {
            power+=data[i]*data[i];
            count++;
          }
        }
        localLevel=.034/Math.max(.034,Math.sqrt(power/count));
      }
      position=0;
      if (walking) play('explore');
    }
    return {play,volume,duck,local};
  }

  window.JohokuMusic={cue,render,create,titles};
})();
