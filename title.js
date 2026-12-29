// The opening shot is a separate painting, framed around the same schoolboy
// in both aspect ratios. The lettering and controls stay sharp and selectable.
(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const gate = document.getElementById('gateArt');
  const tall = document.getElementById('portraitArt');

  function draw(g,w,h,seconds) {
    const portrait = w/h < .79 && tall?.naturalWidth;
    const picture = portrait ? tall : gate;
    if(!picture.naturalWidth) return;
    const ratio = picture.naturalWidth/picture.naturalHeight;
    // Anchor the head on the horizon when wide screens crop the courtyard.
    const height = Math.max(h,Math.min(w/ratio,h*(portrait ? 1.51 : 1.17)));
    const width = height*ratio;
    const top = portrait ? (h-height)*.42 : Math.min((h-height)*.86,h*.815-height*.845);
    const left = (w-width)/2;
    g.fillStyle='#08090a';g.fillRect(0,0,w,h);
    if(left>0){
      // Continue the light at the edges, keeping the actual gate undistorted.
      const edgeWidth=Math.min(100,left);
      for(const side of [-1,1]){
        g.save();
        g.translate(w*.5+side*width*.5,top);g.scale(side,1);
        g.drawImage(picture,side<0?0:picture.naturalWidth-2,0,2,picture.naturalHeight,0,0,edgeWidth,height);
        const fade=g.createLinearGradient(0,0,edgeWidth,0);
        fade.addColorStop(0,'#08090ac9');fade.addColorStop(1,'#08090a');
        g.fillStyle=fade;g.fillRect(0,0,edgeWidth,height);g.restore();
      }
    }
    g.drawImage(picture,left,top,width,height);
    if(left>0){
      const edge=g.createLinearGradient(left,0,left+width,0);
      for(const [u,a] of [[0,.8],[.12,0],[.88,0],[1,.8]])edge.addColorStop(u,'rgba(8,9,10,'+a+')');
      g.fillStyle=edge;g.fillRect(left-1,0,width+2,h);
    }
    const sky=g.createLinearGradient(0,0,0,h);
    for(const [p,col] of [[0,'#090f1b5e'],[.22,'#06101d36'],[.46,'#090e1200'],[.67,'#180d0700'],[.84,'#160a0745'],[1,'#060607e6']])sky.addColorStop(p,col);
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    if(motion.matches) return;
    // Dust caught in the sunlight and the occasional dry leaf across the gate.
    g.save();
    for(let i=0;i<38;i++){
      const phase=i*1.27+seconds*.52;
      const u=(.056+i*.381966+seconds*(.003+i%4*.002))%1;
      const v=(.83+i*.133+seconds*.004)%1;
      const x=w*u+Math.sin(phase)*10,y=h*v+Math.cos(phase*.7)*11;
      const size=Math.max(.85,h/840)*(i%6===0?1.6:.87);
      g.fillStyle='rgba(255,220,141,'+(.28+.26*Math.sin(phase))+')';
      g.fillRect(x,y,size,size);
    }
    for(let i=0;i<5;i++){
      const v=(i*.31+seconds*(.023+.004*i))%1;
      const phase=seconds*1.9+i*4;
      g.save();
      g.translate(w*((.12+i*.47+.22*v)%1)+Math.sin(phase*.64)*23,h*v-8);
      g.rotate(Math.sin(phase)*1.62);
      g.scale(Math.max(.6,h/945),Math.cos(phase*.8)*.77);
      g.globalAlpha=.82*Math.sin(Math.PI*v);
      g.beginPath();g.moveTo(-7,0);g.quadraticCurveTo(-1,-6,8,-1);g.quadraticCurveTo(1,5,-7,0);
      g.fillStyle=i%2?'#7b3821':'#9c5725';g.fill();
      g.strokeStyle='#dfa95c';g.lineWidth=.7;g.stroke();g.restore();
    }
    g.restore();
  }
  window.JohokuTitle={draw};
})();
