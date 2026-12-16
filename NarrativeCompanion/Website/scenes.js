// Each illustration uses the same five inks as the page. Work at the native
// pixel grid so the horizons and silhouettes stay crisp at different widths.
function paintScene(canvas, scene) {
  const ctx = canvas.getContext('2d');
  const palette = getComputedStyle(document.documentElement);
  const [ink, slate, blue, mist, paper] = ['ink','slate','blue','mist','paper']
    .map(key => palette.getPropertyValue('--' + key).trim());
  const width = canvas.width = 256;
  const height = canvas.height = 106;
  let seed = 792;
  function random(n) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor(seed / 2147483647 * n);
  }
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function line(x, y, endX, endY, color) {
    const steps = Math.max(1, Math.abs(x-endX), Math.abs(y-endY));
    for (let i=0; i<=steps; i++) {
      box(x+(endX-x)*i/steps, y+(endY-y)*i/steps, 1, 1, color);
    }
  }
  function moon(x,y,r) {
    for (let i=-r; i<=r; i++) {
      const dx = Math.round(Math.sqrt(r*r-i*i));
      box(x-dx,y+i,2*dx+1,1,paper);
    }
  }
  function pine(x,y,h,color) {
    box(x,y-h,1,h,color);
    for (let i=4; i<h-2; i++) {
      const radius = Math.round(i * .21 * (.65 + (i%6)/12));
      box(x-radius,y-h+i,2*radius+1,1,color);
      if (i%3 === 0) box(x-radius-1,y-h+i+1,radius*2+3,1,color);
    }
  }
  function ridge(base, amplitude, color, forest) {
    let drift = 0;
    for (let x=0; x<width; x++) {
      drift = drift*.95 + (random(3)-1)*.9;
      const y = base + Math.sin(x*.043+base)*amplitude + Math.sin(x*.12)*2 + drift;
      box(x,y,1,height,color);
      if (forest && random(3) === 1) pine(x,y+2,random(8)+4,color);
    }
  }
  function water(level, reflection) {
    box(0,level,width,height-level,blue);
    for (let i=0;i<340;i++) {
      const y=level+random(height-level);
      box(random(width),y,2+random(10),1,random(5) ? ink : mist);
    }
    for (let y=level;y<height;y++) {
      const spread=8+Math.floor((y-level)*.8);
      box(reflection-spread+random(spread*2),y,random(12)+1,1,y%3?paper:mist);
    }
  }
  box(0,0,width,height,blue);
  for (let i=0;i<96;i++) {
    const x=random(width),y=random(50);
    box(x,y,1,1,i%3 ? mist : slate);
    if (i%19 === 0) {
      box(x-1,y,3,1,paper);
      box(x,y-1,1,3,paper);
    }
  }
  const coast = scene === 'adventure';
  moon(coast ? 83 : 184,coast ? 31 : 27,coast ? 16 : 12);
  for (let i=0;i<35;i++) {
    const x=random(width), y=37+random(23);
    box(x,y,random(44)+5,1+random(3),mist);
    box(x-8,y+3,random(26)+4,1,mist);
  }

  if (coast) {
    ridge(59,7,slate,false);
    ridge(70,6,ink,true);
    water(74,82);
    for (let x=119;x<256;x++) {
      const y = Math.max(48,84-(x-119)*.60) + random(4) + Math.sin(x*.11)*3;
      box(x,y,1,90-y+random(4),ink);
      if (x%3) box(x,y,1,random(6),slate);
    }
    for (let x=198;x<256;x+=3) pine(x,60,8+random(17),ink);
    // Lantern, gallery, roof and the keeper's cottage.
    for (let y=28;y<57;y++) {
      const spread = 5+Math.floor((y-28)/9);
      box(177-spread,y,spread*2,1,ink);
      box(178-spread,y,spread,1,paper);
    }
    for (let y=33;y<51;y+=8) box(175,y,2,3,blue);
    box(168,26,18,3,ink);
    box(171,18,12,8,ink);
    box(172,20,10,5,paper);
    box(178,20,1,5,blue);
    for (let y=0;y<7;y++) box(177-y,12+y,y*2+1,1,ink);
    box(177,8,1,6,ink);
    for (let x=97;x<172;x++) {
      const radius=Math.floor((172-x)/10);
      for (let y=22-radius;y<=22+radius;y++) {
        const density = (x-97)/52;
        if ((x*7 + y*3) % 11 < 11*density) box(x,y,1,1,mist);
      }
    }
    box(187,46,14,9,paper);
    box(196,46,6,9,ink);
    for (let y=0;y<6;y++) box(191-y,41+y,7+2*y,1,ink);
    box(190,49,3,5,blue);
    for (const [x,y] of [[110,31],[119,24],[135,36]]) {
      line(x-3,y-2,x,y,ink);
      line(x,y,x+3,y-2,ink);
    }
    for (let x=0;x<85;x++) box(x,73+x*.42+random(4),1,36,ink);
    for (const [x,h] of [[0,86],[14,64],[23,74],[37,47],[46,33],[59,23]]) pine(x,95,h,ink);
    for (let x=178;x<260;x++) box(x,107-(x-178)*.18+random(4),1,17,ink);
  } else if (scene === 'romance') {
    ridge(58,9,slate,true);
    ridge(68,4,ink,true);
    box(0,76,256,30,slate);
    for (let i=0;i<6;i++) line(0,85+i*7,255,74+i,ink);
    for (let x=12;x<208;x+=49) {
      box(x,49,48,30,ink);
      box(x+3,47,42,2,ink);
      for (let k=0;k<5;k++) box(x+3+k*7,54,5,9,random(4) ? paper : mist);
      box(x+39,53,6,20,slate);
      box(x+40,54,4,8,paper);
      box(x,68,37,2,blue);
      box(x+5,79,8,3,ink);
      box(x+36,79,8,3,ink);
    }
    box(0,0,134,5,ink);
    for(let y=0;y<17;y++) box(0,y,138-y*4,1,ink);
    for (const x of [15,70]) {
      box(x,9,5,97,ink);
      line(x,34,x+24,10,ink);
      line(x,34,x-24,10,ink);
    }
    box(105,8,2,14,ink);
    moon(106,30,10);
    line(106,30,102,27,ink);
    line(106,30,106,22,ink);
    box(218,29,3,58,ink);
    box(210,26,19,4,ink);
    box(212,30,15,3,paper);
    box(0,95,256,11,ink);
    box(0,94,256,1,mist);
  } else {
    for(let x=0;x<256;x+=12) {
      const y=31+random(32);
      box(x,y,13,74,slate);
      for(let j=y+4;j<85;j+=6) box(x+3+random(3),j,3,2,mist);
    }
    box(0,86,256,20,ink);
    for(let i=0;i<70;i++) box(random(256),86+random(20),random(13)+1,1,slate);
    box(35,15,121,74,ink);
    box(44,10,102,19,ink);
    box(52,5,86,6,ink);
    for (let x=42;x<151;x+=9) box(x,19,3,60,blue);
    box(60,55,72,34,ink);
    for (let x=63;x<129;x+=13) box(x,64,10,21,mist);
    box(24,31,141,29,ink);
    box(27,35,135,20,paper);
    const letters = ['111100100100111','111010010010111','100110101101101','111100110100111','101111101101101','010101111101101'];
    letters.forEach((pixels,i)=>[...pixels].forEach((v,j)=>{
      if(v==='1') box(52+i*15+(j%3)*3,38+Math.floor(j/3)*3,3,3,ink);
    }));
    for(let x=27;x<163;x+=5) box(x,57,2,1,paper);
    for(let x=0;x<256;x+=8) line(x,92,x+random(26),93,blue);
    box(195,41,3,56,ink);
    box(187,40,19,4,ink);
    box(191,44,12,8,paper);
    box(191,52,12,2,ink);
    for(let i=0;i<95;i++){
      const x=random(256),y=random(99);
      if(x<26||x>165||y<22) line(x,y,x-2,y+4,mist);
    }
  }
}

document.querySelectorAll('canvas[data-scene]').forEach(canvas => paintScene(canvas,canvas.dataset.scene));
