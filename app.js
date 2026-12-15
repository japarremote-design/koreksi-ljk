{
// ================== LAYOUT LEMBAR ==================
const L={blocks:5,rows:10,opts:4,maxQ:50};
const OPT='ABCD';
const qPos=q=>({b:Math.floor(q/L.rows),r:q%L.rows}); // q 0-based

// ================== MATEMATIKA ==================
function solve(A,b){const n=b.length;A=A.map(r=>r.slice());b=b.slice();
 for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;
  [A[c],A[p]]=[A[p],A[c]];[b[c],b[p]]=[b[p],b[c]];const d=A[c][c];if(Math.abs(d)<1e-12)return null;
  for(let r=0;r<n;r++){if(r===c)continue;const f=A[r][c]/d;if(!f)continue;for(let k=c;k<n;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c];}}
 return b.map((v,i)=>v/A[i][i]);}
function fitH(pairs){ // pairs: [u,v,x,y]; least squares, normalised
 let mx=0,my=0;for(const p of pairs){mx+=p[2];my+=p[3];}mx/=pairs.length;my/=pairs.length;
 let s=0;for(const p of pairs)s+=Math.hypot(p[2]-mx,p[3]-my);s=s/pairs.length||1;
 const M=Array.from({length:8},()=>new Array(8).fill(0)),B=new Array(8).fill(0);
 const add=(r,y)=>{for(let i=0;i<8;i++){if(!r[i])continue;B[i]+=r[i]*y;for(let j=0;j<8;j++)M[i][j]+=r[i]*r[j];}};
 for(const [u,v,X,Y] of pairs){const x=(X-mx)/s,y=(Y-my)/s;add([u,v,1,0,0,0,-x*u,-x*v],x);add([0,0,0,u,v,1,-y*u,-y*v],y);}
 const h=solve(M,B);if(!h)return null;
 const H=[[h[0],h[1],h[2]],[h[3],h[4],h[5]],[h[6],h[7],1]];
 return mul([[s,0,mx],[0,s,my],[0,0,1]],H);}
function mul(A,B){return A.map((r,i)=>B[0].map((_,j)=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));}
function ap(H,u,v){const w=H[2][0]*u+H[2][1]*v+H[2][2];return[(H[0][0]*u+H[0][1]*v+H[0][2])/w,(H[1][0]*u+H[1][1]*v+H[1][2])/w];}

// ================== OMR ==================
const MAXDIM=1600;
function loadCanvas(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);const im=new Image();
 im.onload=()=>{const sc=Math.min(2.5,MAXDIM/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');
  c.width=Math.round(im.naturalWidth*sc);c.height=Math.round(im.naturalHeight*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c);};
 im.onerror=()=>rej(new Error('Gambar tidak bisa dibuka'));im.src=url;});}

function prep(cv){
 const W=cv.width,H=cv.height,d=cv.getContext('2d').getImageData(0,0,W,H).data;
 const g=new Uint8Array(W*H);for(let i=0,j=0;i<W*H;i++,j+=4)g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
 const II=new Int32Array((W+1)*(H+1));
 for(let y=0;y<H;y++){let rs=0;for(let x=0;x<W;x++){rs+=g[y*W+x];II[(y+1)*(W+1)+x+1]=II[y*(W+1)+x+1]+rs;}}
 const box=(x,y,r)=>{const x0=Math.max(0,x-r),y0=Math.max(0,y-r),x1=Math.min(W,x+r+1),y1=Math.min(H,y+r+1);
  return(II[y1*(W+1)+x1]-II[y0*(W+1)+x1]-II[y1*(W+1)+x0]+II[y0*(W+1)+x0])/((x1-x0)*(y1-y0));};
 return{W,H,g,d,box};}

function blobs(P){
 const{W,H,g,box}=P,r=Math.max(7,Math.round(Math.max(W,H)*0.008));
 const m=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const b=box(x,y,r),i=y*W+x;if(g[i]<b-Math.max(10,b*.13))m[i]=1;}
 // tebalkan 1 px supaya cincin yang putus-putus menyambung
 const m2=new Uint8Array(W*H);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(m[i]||m[i-1]||m[i+1]||m[i-W]||m[i+W])m2[i]=1;}
 const lab=new Uint8Array(W*H),st=new Int32Array(W*H),out=[],maxS=Math.max(W,H)/18;
 for(let i=0;i<W*H;i++){if(!m2[i]||lab[i])continue;let sp=0;st[sp++]=i;lab[i]=1;let x0=W,x1=0,y0=H,y1=0,n=0;
  while(sp){const p=st[--sp],x=p%W,y=(p-x)/W;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   for(let dy=-1;dy<=1;dy++){const ny=y+dy;if(ny<0||ny>=H)continue;for(let dx=-1;dx<=1;dx++){const nx=x+dx;if(nx<0||nx>=W)continue;const q=ny*W+nx;if(m2[q]&&!lab[q]){lab[q]=1;st[sp++]=q;}}}}
  const w=x1-x0+1,h=y1-y0+1;
  if(w>=7&&h>=7&&w<maxS&&h<maxS&&Math.abs(w-h)<=.3*Math.max(w,h)){const f=n/(w*h);if(f>.1&&f<.95)out.push({x:(x0+x1)/2,y:(y0+y1)/2,s:(w+h)/2});}}
 P.mask=m;return out;}

function detect(P){
 let C=blobs(P);if(C.length<40)throw new Error('Bulatan jawaban tidak terdeteksi. Foto ulang lebih terang & dekat.');
 // buang huruf di dalam bulatan (komponen kecil di dalam komponen lebih besar)
 C=C.filter(a=>!C.some(b=>b!==a&&b.s>a.s*1.5&&Math.abs(b.x-a.x)<b.s*.4&&Math.abs(b.y-a.y)<b.s*.4));
 // ukuran dominan: hanya yang punya tetangga sejenis berjarak ±1,2× ukurannya (pola bulatan)
 for(const a of C)a.nb=C.some(b=>b!==a&&Math.abs(b.s-a.s)<=a.s*.15&&(d=>d>a.s*.95&&d<a.s*1.5)(Math.hypot(b.x-a.x,b.y-a.y)));
 let best=0,bs=0;for(const a of C){if(!a.nb)continue;let n=0;for(const b of C)if(b.nb&&Math.abs(b.s-a.s)<=a.s*.15)n++;if(n>best){best=n;bs=a.s;}}
 C=C.filter(c=>Math.abs(c.s-bs)<=bs*.22);if(window.__dbg){window.__C=C.slice();console.log('size',bs,C.length);}
 // jarak tetangga & arah grid
 const nn=C.map(a=>{let bd=1e9,bv=null;for(const b of C){if(a===b)continue;const d=Math.hypot(b.x-a.x,b.y-a.y);if(d<bd){bd=d;bv=[b.x-a.x,b.y-a.y];}}return{d:bd,v:bv};});
 const ds=nn.map(n=>n.d).sort((a,b)=>a-b),sp=ds[ds.length>>1];
 const hist=new Array(90).fill(0);for(const n of nn){if(!n.v||n.d>sp*1.5)continue;let a=Math.atan2(n.v[1],n.v[0])*180/Math.PI;a=((a%90)+90)%90;hist[Math.floor(a)%90]++;}
 let pk=0,pv=-1;for(let i=0;i<90;i++){const v=hist[(i+89)%90]+2*hist[i]+hist[(i+1)%90];if(v>pv){pv=v;pk=i;}}
 let sa=0,sn=0;for(const n of nn){if(!n.v||n.d>sp*1.5)continue;let a=Math.atan2(n.v[1],n.v[0])*180/Math.PI;a=((a%90)+90)%90;let dd=a-(pk+.5);dd=((dd+45)%90+90)%90-45;if(Math.abs(dd)<4){sa+=dd;sn++;}}
 let th=(pk+.5+(sn?sa/sn:0))*Math.PI/180;
 const rot=t=>C.map(c=>({c,x:c.x*Math.cos(t)+c.y*Math.sin(t),y:-c.x*Math.sin(t)+c.y*Math.cos(t)}));
 let R=rot(th);
 // rantai tetangga: bulatan asli berderet (4 mendatar, 10 menurun); bintik acak tidak
 const link=(a,sx,sy)=>{let bd=1e9,bb=null;for(const b of R){if(a===b)continue;const dx=(b.x-a.x)*sx+(b.y-a.y)*sy,dp=Math.abs((b.x-a.x)*sy-(b.y-a.y)*sx);
  if(dx>.7*sp&&dx<1.5*sp&&dp<.35*sp&&dx<bd){bd=dx;bb=b;}}return bb;};
 for(const a of R){a.L=[link(a,1,0),link(a,-1,0),link(a,0,1),link(a,0,-1)];}
 const run=(a,k)=>{let n=0,p=a;while(n<12&&(p=p.L[k]))n++;return n;};
 R=R.filter(a=>{const h=1+run(a,0)+run(a,1),v=1+run(a,2)+run(a,3);return Math.max(h,v)>=4;});if(window.__dbg)window.__R=R.map(r=>r.c);
 // klaster terbesar (gabung antar blok)
 const grp=new Array(R.length).fill(-1);let gi=0,bigG=-1,bigN=0;
 const gN=[];
 for(let i=0;i<R.length;i++){if(grp[i]>=0)continue;const q=[i];grp[i]=gi;let n=0;while(q.length){const a=R[q.pop()];n++;for(let j=0;j<R.length;j++){if(grp[j]<0&&Math.hypot(R[j].x-a.x,R[j].y-a.y)<sp*3.8){grp[j]=gi;q.push(j);}}}
  gN.push(n);if(n>bigN){bigN=n;bigG=gi;}gi++;}
 R=R.filter((_,i)=>gN[grp[i]]>=Math.min(12,bigN));
 if(R.length<40)throw new Error('Pola lembar jawaban tidak dikenali. Pastikan semua nomor 1–50 masuk foto.');
 let xs=R.map(r=>r.x),ys=R.map(r=>r.y);
 if(Math.max(...ys)-Math.min(...ys)>Math.max(...xs)-Math.min(...xs)){th+=Math.PI/2;const S=new Set(R.map(r=>r.c));R=rot(th).filter(r=>S.has(r.c));}
 const keep=new Set(R.map(r=>r.c));
 // beri koordinat (kolom,baris) per blok lewat penelusuran tetangga; potongan blok yang terputus coretan digabung lagi
 const label=t=>{const Q=rot(t).filter(r=>keep.has(r.c));
  const lk=(a,sx,sy)=>{let bd=1e9,bb=null;for(const b of Q){if(a===b)continue;const dx=(b.x-a.x)*sx+(b.y-a.y)*sy,dp=Math.abs((b.x-a.x)*sy-(b.y-a.y)*sx);if(dx>.7*sp&&dx<1.5*sp&&dp<.35*sp&&dx<bd){bd=dx;bb=b;}}return bb;};
  for(const a of Q){a.L=[lk(a,1,0),lk(a,-1,0),lk(a,0,1),lk(a,0,-1)];a.cmp=-1;}
  let comps=[];
  for(const a of Q){if(a.cmp>=0)continue;const id=comps.length,list=[];a.cmp=id;a.i=0;a.j=0;const q=[a];
   while(q.length){const p=q.pop();list.push(p);[[0,1,0],[1,-1,0],[2,0,1],[3,0,-1]].forEach(([k,di,dj])=>{const b=p.L[k];if(b&&b.cmp<0){b.cmp=id;b.i=p.i+di;b.j=p.j+dj;q.push(b);}});
    for(const b of Q)if(b.cmp<0&&b.L.includes(p)){const k=b.L.indexOf(p);b.cmp=id;b.i=p.i+[-1,1,0,0][k];b.j=p.j+[0,0,-1,1][k];q.push(b);}}
   comps.push(list);}
  const org=c=>[c.reduce((s,p)=>s+p.x-p.i*sp,0)/c.length,c.reduce((s,p)=>s+p.y-p.j*sp,0)/c.length];
  comps=comps.filter(c=>c.length>=3).sort((a,b)=>b.length-a.length);
  // gabungkan potongan yang sekolom (blok sama)
  for(let a=0;a<comps.length;a++)for(let b=a+1;b<comps.length;b++){const A=comps[a],Bc=comps[b];if(!A.length||!Bc.length)continue;
   const[ax,ay]=org(A),[bx,by]=org(Bc);if(Math.abs(bx-ax)>2.6*sp&&Math.abs(Math.round((bx-ax)/sp))>3)continue;
   const xa=[Math.min(...A.map(p=>p.x)),Math.max(...A.map(p=>p.x))],xb=[Math.min(...Bc.map(p=>p.x)),Math.max(...Bc.map(p=>p.x))];
   if(xb[0]>xa[1]+1.2*sp||xa[0]>xb[1]+1.2*sp)continue;
   const di=Math.round((bx-ax)/sp),dj=Math.round((by-ay)/sp);Bc.forEach(p=>{p.i+=di;p.j+=dj;});A.push(...Bc);Bc.length=0;}
  comps=comps.filter(c=>c.length>=5);
  for(const c of comps){const mi=Math.min(...c.map(p=>p.i)),mj=Math.min(...c.map(p=>p.j));c.forEach(p=>{p.i-=mi;p.j-=mj;});c.spanI=Math.max(...c.map(p=>p.i));c.spanJ=Math.max(...c.map(p=>p.j));const o=org(c);c.x0=o[0];c.y0=o[1];}
  return comps;};
 const back=(t,x,y)=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)];
 let comps=label(th);
 // arah: nomor soal tercetak di KIRI kolom A. Kalau tinta lebih banyak di kanan, lembar terbalik.
 let lft=0,rgt=0;for(const c of comps){if(c.spanI<3)continue;for(let r=0;r<=c.spanJ;r++){const yy=c.y0+r*sp;
   lft+=inkAt(P,...back(th,c.x0-1.6*sp,yy),sp*.35)*c.length;rgt+=inkAt(P,...back(th,c.x0+4.6*sp,yy),sp*.35)*c.length;}}
 if(rgt>lft*1.15){th+=Math.PI;comps=label(th);}
 if(window.__dbg)console.log('comps',JSON.stringify(comps.map(c=>[c.length,c.spanI,c.spanJ,Math.round(c.x0)])),'sp',sp);
 if(!comps.length)throw new Error('Kolom jawaban tidak terbaca.');
 // tentukan nomor blok: blok paling kanan = soal 41–50 (selalu kosong, paling mudah terbaca)
 comps.sort((a,b)=>a.x0-b.x0);const KN=6.26,xr=comps[comps.length-1].x0;
 const slot=new Map();for(const c of comps){const b=L.blocks-1+Math.round((c.x0-xr)/(KN*sp));if(b<0||b>=L.blocks)continue;
  if(!slot.has(b)||slot.get(b).length<c.length)slot.set(b,c);}
 if(slot.size<2)throw new Error('Kolom jawaban tidak lengkap terbaca. Pastikan nomor 1–50 masuk foto & terang.');
 const B=[...slot.entries()].sort((a,b)=>a[0]-b[0]);
 // samakan baris antar blok (kalau baris teratas satu blok tidak terbaca)
 const ref=B.map(e=>e[1]).reduce((a,b)=>(b.spanJ>a.spanJ||(b.spanJ===a.spanJ&&b.length>a.length))?b:a);
 const rowY=c=>{const m={};for(const p of c)(m[p.j]=m[p.j]||[]).push(p.y);for(const k in m)m[k]=m[k].reduce((s,v)=>s+v,0)/m[k].length;return m;};
 const ry=rowY(ref);
 for(const[,c]of B){if(c===ref)continue;let bo=0,be=1e18;const cy=rowY(c);
  for(let o=0;o<=Math.max(0,L.rows-1-c.spanJ);o++){let e=0,n=0;for(const k in cy){const r=ry[+k+o];if(r!==undefined){e+=(cy[k]-r)**2;n++;}}if(n&&e/n<be){be=e/n;bo=o;}}
  c.forEach(p=>p.j+=bo);}
 const fitLab=lab=>{let bK=6.26,bH=null,bE=1e18;for(let K=5;K<=8;K+=.02){const H=fitH(lab.map(([b,i,j,x,y])=>[b*K+i,j,x,y]));if(!H)continue;let e=0;for(const[b,i,j,x,y]of lab){const[px,py]=ap(H,b*K+i,j);e+=(px-x)**2+(py-y)**2;}if(e<bE){bE=e;bK=K;bH=H;}}return{H:bH,K:bK};};
 // kolom: blok yang kolom A/D-nya tak terbaca disesuaikan setelah perkiraan awal
 const full=B.filter(([,c])=>c.spanI>=3),part=B.filter(([,c])=>c.spanI<3);
 const lab=[];(full.length>=2?full:B).forEach(([b,c])=>c.forEach(p=>lab.push([b,p.i,p.j,p.c.x,p.c.y])));
 let F0=fitLab(lab);
 if(full.length>=2)for(const[b,c]of part){let bo=0,be=1e18;for(let o=0;o<=3-c.spanI;o++){let e=0;for(const p of c){const[px,py]=ap(F0.H,b*F0.K+p.i+o,p.j);e+=(px-p.c.x)**2+(py-p.c.y)**2;}if(e<be){be=e;bo=o;}}
  c.forEach(p=>{p.i+=bo;lab.push([b,p.i,p.j,p.c.x,p.c.y]);});}
 if(part.length&&full.length>=2)F0=fitLab(lab);
 let bK=F0.K,bH=F0.H;
 if(!bH)throw new Error('Gagal mengenali posisi');
 const pts=C;
 const res=fitGrid(P,pts,null,sp,bK,bH);
 res.cands=pts;return res;}

function H4(K,cor){const U=(L.blocks-1)*K+L.opts-1,V=L.rows-1;
 return fitH([[0,0,cor[0].x,cor[0].y],[U,0,cor[1].x,cor[1].y],[0,V,cor[2].x,cor[2].y],[U,V,cor[3].x,cor[3].y]]);}
function gridPts(K){const a=[];for(let b=0;b<L.blocks;b++)for(let r=0;r<L.rows;r++)for(let o=0;o<L.opts;o++)a.push([b*K+o,r]);return a;}
function match(H,K,pts,sp){const pr=[];let sc=0;for(const[u,v]of gridPts(K)){const[x,y]=ap(H,u,v);let bd=1e9,bp=null;
  for(const p of pts){const d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;bp=p;}}bd=Math.sqrt(bd);
  if(bd<.4*sp){pr.push([u,v,bp.x,bp.y]);sc+=1-bd/(.4*sp);}}return{pr,sc};}
function fitGrid(P,pts,cor,sp,K0,H0){
 let bK=K0,bH=H0||H4(bK,cor);const auto=!!H0;
 if(!bH)throw new Error('Gagal mengenali posisi');
 let H=bH,n=0;
 for(let it=0;it<4;it++){const{pr}=match(H,bK,pts,sp);n=pr.length;if(pr.length<12)break;const H2=fitH(pr);if(H2)H=H2;}
 // cek terbalik 180°: nomor soal ada di kiri kolom pertama
 const U=(L.blocks-1)*bK+L.opts-1;
 const dens=(u0)=>{let s=0;for(let r=0;r<L.rows;r++){const[x,y]=ap(H,u0,r);s+=inkAt(P,x,y,sp*.4);}return s;};
 return{H,K:bK,sp,matched:n};}
function inkAt(P,x,y,r){const{W,H,mask}=P;let s=0,n=0;x|=0;y|=0;r|=0;for(let yy=y-r;yy<=y+r;yy++)for(let xx=x-r;xx<=x+r;xx++){if(xx<0||yy<0||xx>=W||yy>=H)continue;n++;s+=mask[yy*W+xx];}return n?s/n:0;}

function readFills(P,G){ // skor kegelapan rata-rata di dalam bulatan (0 = putih kertas)
 const{W,H:Hh,g,box}=P,{H,K}=G,out=[];
 for(let q=0;q<L.maxQ;q++){const{b,r}=qPos(q),row=[];
  for(let o=0;o<L.opts;o++){const u=b*K+o;const[x,y]=ap(H,u,r);const[x2,y2]=ap(H,u+1,r);const sp=Math.hypot(x2-x,y2-y);
   const ri=sp*.32,R=Math.round(sp*1.6);const bg=Math.max(1,box(Math.round(x),Math.round(y),R));let n=0,sm=0;
   for(let yy=Math.floor(y-ri);yy<=Math.ceil(y+ri);yy++)for(let xx=Math.floor(x-ri);xx<=Math.ceil(x+ri);xx++){
    if(xx<0||yy<0||xx>=W||yy>=Hh||(xx-x)**2+(yy-y)**2>ri*ri)continue;n++;sm+=Math.max(0,1-g[yy*W+xx]/bg);}
   row.push(n?sm/n:0);}
  out.push(row);}
 return out;}
let LV=0;try{LV=+localStorage.getItem('koreksi-ljk-v1-lv')||0;}catch(e){}
const SENS=[0,.11,.07,.045]; // 0 = otomatis, lalu normal, peka, sangat peka
function autoThr(X){ // cari batas otomatis: pisahkan jawaban (kontras tinggi) dari yang kosong
 const c=X.map(r=>{const v=[...r].sort((a,b)=>b-a);return v[0]-(v[2]+v[3])/2;}).sort((a,b)=>a-b);
 let best=.11,bv=-1;for(let i=3;i<c.length-3;i++){const lo=c.slice(0,i),hi=c.slice(i),ml=lo.reduce((a,b)=>a+b,0)/lo.length,mh=hi.reduce((a,b)=>a+b,0)/hi.length;
  const v=lo.length*hi.length*(mh-ml)**2;if(v>bv&&mh-ml>.07){bv=v;best=(c[i-1]+c[i])/2;}}
 return Math.min(.11,Math.max(.035,best));}
function decide(D,lv=0){
 // patokan kosong per kolom huruf (huruf A/B/C/D tercetak beda tebalnya)
 const base=[0,1,2,3].map(o=>{const v=D.map(r=>r[o]).sort((a,b)=>a-b);return v[Math.floor(v.length*.4)];});
 const X=D.map(r=>r.map((v,o)=>v-base[o]));
 const thr=SENS[lv]||autoThr(X);
 const marks=X.map(()=>[0,0,0,0]);
 const ans=X.map((row,q)=>{const idx=row.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]);const[s1,i1]=idx[0],[s2,i2]=idx[1];
  const rest=(idx[2][0]+idx[3][0])/2;
  if(s1<thr||s1-rest<thr)return null;
  marks[q][i1]=1;
  if(s2>=thr&&s2-rest>=thr&&s2>=s1*.6){marks[q][i2]=1;return'X';}
  return OPT[i1];});
 ans.marks=marks;return ans;}
function analyze(cv,manual){
 const P=prep(cv);blobs(P);
 let G;
 if(manual){const pts=manual.pts||[];G=fitGrid(P,manual.cands||[],manual.cor,manual.sp,manual.K);
  if(G.matched<60)G.H=H4(manual.K,manual.cor);G.cands=manual.cands;}
 else G=detect(P);
 const D=readFills(P,G),ans=decide(D,LV);return{P,G,D,F:ans.marks,ans};}

// ================== DATA ==================
const DEF_KEY='BBBBCDBBCB'+'BAACBCDCBB'+'CCAA-AAAAA'+'CDCBAAABA-';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const mkExam=(name,n,keyStr)=>({id:uid(),name,n,key:[...(keyStr||'').padEnd(50,'-')].map(c=>OPT.includes(c)?c:null),bonus:[...(keyStr||'').padEnd(50,'.')].map(c=>c==='-')});
let DB={exams:[],results:[],rosters:{}};let cur=null;
const LS='koreksi-ljk-v1';
function loadLocal(){try{const s=JSON.parse(localStorage.getItem(LS));if(s&&s.exams)DB=cleanDB(s);}catch(e){}
 DB.rosters=DB.rosters||{};
 if(!DB.exams.length)DB.exams.push({...mkExam('AAS Ganjil 2026/2027',40,DEF_KEY),def:1});
 try{cur=localStorage.getItem(LS+'-cur');}catch(e){} if(!DB.exams.find(e=>e.id===cur))cur=DB.exams[0].id;}
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify(DB));localStorage.setItem(LS+'-cur',cur);}catch(e){}}
const ex=()=>DB.exams.find(e=>e.id===cur);

// ---- pembersih data (hanya bentuk yang sah; sama aturannya dengan server) ----
const OPT4=['A','B','C','D'],isId=v=>typeof v==='string'&&/^[a-z0-9]{1,40}$/i.test(v);
const ctxt=(v,m)=>(typeof v==='string'||typeof v==='number')?String(v).replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,m):'';
function cExam(e){if(!e||typeof e!=='object'||!isId(e.id))return null;const n=Number(e.n);if(!Number.isInteger(n)||n<1||n>50)return null;
 return{id:e.id,name:ctxt(e.name,80)||'Ujian',n,key:Array.from({length:50},(_,i)=>Array.isArray(e.key)&&OPT4.includes(e.key[i])?e.key[i]:null),bonus:Array.from({length:50},(_,i)=>Array.isArray(e.bonus)&&e.bonus[i]===true),...(e.def?{def:1}:{})};}
function cRes(r){if(!r||typeof r!=='object'||!isId(r.id)||!isId(r.examId))return null;
 return{id:r.id,examId:r.examId,nama:ctxt(r.nama,80),kelas:ctxt(r.kelas,30),absen:ctxt(r.absen,6).replace(/[^0-9]/g,''),ans:Array.from({length:50},(_,i)=>{const a=Array.isArray(r.ans)?r.ans[i]:'';return a==='X'||OPT4.includes(a)?a:'';}),t:Number(r.t)||Date.now()};}
function cleanDB(d){d=d&&typeof d==='object'?d:{};const ro={};
 if(d.rosters&&typeof d.rosters==='object')for(const[k,v]of Object.entries(d.rosters)){const kk=ctxt(k,30);if(kk&&!['__proto__','constructor','prototype'].includes(kk)&&Array.isArray(v))ro[kk]=v.slice(0,200).map(x=>ctxt(x,80)).filter(Boolean);}
 return{exams:(Array.isArray(d.exams)?d.exams:[]).map(cExam).filter(Boolean),results:(Array.isArray(d.results)?d.results:[]).map(cRes).filter(Boolean),rosters:ro,deleted:(Array.isArray(d.deleted)?d.deleted:[]).filter(x=>typeof x==='string')};}

// ---- sinkron ke server (data.json di GitHub lewat /api/data) ----
let PIN='',ADMIN='';
try{const o=JSON.parse(localStorage.getItem(LS+'-pin2')||'null');if(o&&o.exp>Date.now()&&typeof o.p==='string')PIN=o.p;localStorage.removeItem(LS+'-pin');}catch(e){}
const savePin=()=>{try{localStorage.setItem(LS+'-pin2',JSON.stringify({p:PIN,exp:Date.now()+30*864e5}));}catch(e){}};
let DEV='HP';try{DEV=localStorage.getItem(LS+'-dev')||'';if(!DEV){DEV='HP-'+Math.random().toString(36).slice(2,6);localStorage.setItem(LS+'-dev',DEV);}}catch(e){}
let online=false;const syncEl=document.getElementById('sync');
const ADMIN_OPS=new Set(['deleteExam','replace','deleteRoster']);
class ApiErr extends Error{constructor(m,s,c){super(m);this.s=s;this.code=c;}}
async function api(method,body){
 const r=await fetch('/api/data',{method,headers:{'content-type':'application/json','x-pin':PIN,'x-dev':DEV,...(ADMIN?{'x-admin':ADMIN}:{})},body:body?JSON.stringify(body):undefined});
 let j=null;try{j=await r.json();}catch(e){}
 if(r.status===401){const p=await popup({type:'lock',title:PIN?'PIN salah':'Masukkan PIN',msg:PIN?'Coba ketik ulang PIN aplikasi.':'Ketik PIN aplikasi supaya data tersimpan di server.',input:{type:'password',placeholder:'PIN aplikasi'},ok:'Masuk',cancel:'Pakai lokal'});
  if(!p)throw new ApiErr('PIN dibatalkan',401);PIN=p.trim();savePin();return api(method,body);}
 if(r.status===403&&j&&j.code==='admin'){const p=await popup({type:'lock',title:ADMIN?'PIN admin salah':'Butuh PIN admin',msg:'Hapus ujian, hapus daftar kelas, dan pulihkan backup perlu PIN admin.',input:{type:'password',placeholder:'PIN admin'},ok:'Lanjut',cancel:'Batal'});
  if(!p){ADMIN='';throw new ApiErr('Dibatalkan',403,'admin-cancel');}ADMIN=p.trim();return api(method,body);}
 if(!r.ok)throw new ApiErr((j&&j.error)||('Server '+r.status),r.status,j&&j.code);
 return j;}
// gabungkan data server dengan data HP (yang belum terkirim tidak hilang)
function mergeServer(raw){const local=DB,d=cleanDB(raw);const del=new Set(d.deleted);
 const ri=new Set(d.results.map(r=>r.id)),ei=new Set(d.exams.map(e=>e.id));
 const me=local.exams.filter(e=>!ei.has(e.id)&&!del.has(e.id)&&!(e.def&&d.exams.length&&!local.results.some(r=>r.examId===e.id)));
 const mr=local.results.filter(r=>!ri.has(r.id)&&!del.has(r.id)&&!del.has(r.examId));
 const mk=Object.keys(local.rosters||{}).filter(k=>!(k in d.rosters)&&!del.has('roster:'+k));
 DB=d;DB.exams.push(...me);DB.results.push(...mr);mk.forEach(k=>DB.rosters[k]=local.rosters[k]);
 if(!DB.exams.length)DB.exams.push({...mkExam('AAS Ganjil 2026/2027',40,DEF_KEY),def:1});
 if(!DB.exams.find(e=>e.id===cur))cur=DB.exams[0].id;saveLocal();
 return(me.length||mr.length||mk.length)?{exams:me,results:mr,rosters:Object.fromEntries(mk.map(k=>[k,DB.rosters[k]]))}:null;}
let setupWarned=false;
async function pull(){try{const d=await api('GET');online=true;$('outBtn').hidden=false;
  const m=mergeServer(d);syncEl.textContent='☁ Tersimpan di server';renderAll();autoName();
  if(m)push('merge',m);flush();}
 catch(e){online=false;syncEl.textContent='Mode lokal (server belum aktif)';
  if(e.code==='setup'&&!setupWarned){setupWarned=true;popup({type:'warn',title:'Server belum siap',msg:e.message+'\n\nAtur di Vercel → Settings → Environment Variables, lalu Redeploy. Sementara ini data hanya tersimpan di HP.'});}
  else if(e.s===429)toast('warn','Terlalu banyak salah PIN','Coba lagi 15 menit lagi.',5000);}}
// antrean: beberapa simpanan digabung jadi 1 kiriman (hemat kuota GitHub)
let pending=false,outbox=[],flushT=null,flushing=false;
function push(op,data){saveLocal();if(!online){pending=true;return;}outbox.push({op,data});clearTimeout(flushT);flushT=setTimeout(flush,400);}
async function flush(){if(flushing||!outbox.length||!online)return;flushing=true;const ops=outbox.splice(0,100);syncEl.textContent='⏳ Menyimpan…';
 try{const d=await api('POST',ops.length===1?ops[0]:{op:'batch',data:ops});
  if(d&&d.exams){const m=mergeServer(d);renderSiswa();if(m&&!ops.some(o=>o.op==='merge'))outbox.push({op:'merge',data:m});}
  pending=false;syncEl.textContent='☁ Tersimpan di server';}
 catch(e){if(e.s===400){toast('warn','Ada data yang ditolak server','Periksa isian lalu simpan ulang.',4500);}
  else{outbox.unshift(...ops);pending=true;syncEl.textContent='⚠ Belum terkirim, tersimpan di HP';toast('warn','Belum terkirim ke server','Data aman di HP ini, akan dikirim ulang otomatis.',4500);}}
 finally{flushing=false;if(outbox.length&&!pending){clearTimeout(flushT);flushT=setTimeout(flush,400);}}}
// aksi admin (hapus ujian/kelas, pulihkan): langsung ke server, baru diterapkan di HP kalau berhasil
async function adminOp(op,data){if(!online){popup({type:'info',title:'Perlu tersambung ke server',msg:'Aksi ini hanya bisa dilakukan saat tersambung ke server.'});return false;}
 loading('Menyimpan…');
 try{const d=await api('POST',{op,data});closePop();if(d&&d.exams){mergeServer(d);renderAll();}return true;}
 catch(e){closePop();if(e.code!=='admin-cancel')popup({type:'err',title:'Tidak berhasil',msg:e.code==='admin-setup'?'ADMIN_PIN belum diatur di Vercel (min. 8 karakter, beda dari PIN guru).':e.message});return false;}}
// kirim ulang yang tertunda tiap 60 detik / saat online lagi
setInterval(()=>{if(online){pending=false;pull();}},60000);
window.addEventListener('online',()=>pull());

// ================== SKOR ==================
function grade(ans,E){const st=[];let B=0,S=0,K=0,D=0,Bo=0;
 for(let q=0;q<E.n;q++){let s;if(E.bonus[q]){s='bon';Bo++;}else if(!ans[q]){s='nil';K++;}else if(ans[q]==='X'){s='dbl';D++;}
  else if(ans[q]===E.key[q]){s='ok';B++;}else{s='no';S++;}st.push(s);}
 const nilai=E.n?Math.round((B+Bo)/E.n*10000)/100:0;return{st,B,S,K,D,Bo,nilai};}
const fmt=v=>String(v).replace('.',',');

// ================== UI KOREKSI ==================
const $=id=>document.getElementById(id);
// ================== POPUP & TOAST ==================
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const ICO={ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',err:'<path d="M6 6l12 12M18 6L6 18"/>',warn:'<path d="M12 5v9M12 18.5v.5"/>',info:'<path d="M12 11v7M12 6v.5"/>',ask:'<path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7V14M12 18v.5"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',del:'<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'};
const svg=t=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICO[t]||ICO.info}</svg>`;
let popDone=null;
function popup({type='info',title='',msg='',input=null,ok='OK',cancel=null,danger=false}={}){
 if(popDone)popDone(null);
 const P=$('pop');P.className='pop t-'+type;P.hidden=false;
 $('popI').innerHTML=type==='load'?'<div class="spin"></div>':svg(type);$('popT').textContent=title;$('popM').textContent=msg;$('popM').classList.toggle('left',msg.includes('•'));
 const inp=$('popIn');inp.hidden=!input;if(input){inp.value=input.value||'';inp.type=input.type||'text';inp.placeholder=input.placeholder||'';inp.inputMode=input.inputmode||'text';setTimeout(()=>inp.focus(),80);}
 $('popB').innerHTML=type==='load'?'':(cancel?`<button class="n" data-v="0">${esc(cancel)}</button>`:'')+`<button class="y${danger?' d':''}" data-v="1">${esc(ok)}</button>`;
 if(!input&&type!=='load')setTimeout(()=>$('popB').querySelector('.y')?.focus(),80);
 return new Promise(res=>{popDone=v=>{popDone=null;P.hidden=true;res(v);};});}
const closePop=()=>{if(popDone)popDone(null);};
const loading=(title,msg='')=>{popup({type:'load',title,msg});};
$('popB').onclick=e=>{const b=e.target.closest('button');if(!b||!popDone)return;const inp=$('popIn');popDone(b.dataset.v==='1'?(inp.hidden?true:inp.value.trim()):(inp.hidden?false:null));};
$('popIn').onkeydown=e=>{if(e.key==='Enter')$('popB').querySelector('.y').click();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&popDone&&!$('pop').classList.contains('t-load'))$('popB').querySelector('.n,.y')?.click();});
let toastT;
function toast(type,title,msg='',ms=3200){document.querySelectorAll('.toast').forEach(t=>t.remove());clearTimeout(toastT);
 const t=document.createElement('div');t.className='toast t-'+type;t.style.setProperty('--d',ms+'ms');t.setAttribute('role','status');
 t.innerHTML=`<div class="ic">${svg(type)}</div><div><b></b><span></span></div><i></i>`;t.querySelector('b').textContent=title;t.querySelector('span').textContent=msg;
 t.onclick=()=>t.remove();document.body.appendChild(t);toastT=setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),300);},ms);}
let queue=[],curRes=null;
let src='',siapKey='';
async function siapFoto(){const kv=$('fKelas').value.trim(),key=rosterKey(kv)||kv,list=key&&DB.rosters[key];const id=cur+'|'+normK(key);
 if(siapKey===id)return true;
 if(!kv){popup({type:'info',title:'Kelas belum diisi',msg:'Pilih atau ketik kelas dulu sebelum memfoto.'});return false;}
 const a=parseInt($('fAbsen').value)||1;
 const ok=await popup({type:'ask',title:'Sebelum mulai memfoto',msg:`Ujian: ${ex().name}\nKelas: ${key}${list?` (${list.length} siswa)`:' (belum ada daftar siswa)'}\nMulai: no. ${a}${list&&list[a-1]?' — '+list[a-1]:''}\n\nApakah Anda sudah yakin urutan nama siswa SAMA dengan urutan LJK dan nama kelas sudah benar?`,ok:'Ya, mulai',cancel:'Cek lagi'});
 if(ok)siapKey=id;return!!ok;}
document.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',async()=>{if(await siapFoto())$(b.dataset.pick).click();}));
['fKelas'].forEach(i=>$(i).addEventListener('change',()=>{siapKey='';}));
$('examSel').addEventListener('change',()=>{siapKey='';});
$('fileIn').onchange=e=>{src='gal';queue=[...e.target.files];e.target.value='';nextInQueue();};
$('camIn').onchange=e=>{src='cam';queue=[...e.target.files];e.target.value='';nextInQueue();};
$('skipBtn').onclick=()=>nextInQueue();
async function nextInQueue(){
 if(!queue.length){$('skipBtn').hidden=true;return;}
 const f=queue.shift();$('skipBtn').hidden=!queue.length;
 loading('Membaca lembar jawaban…',queue.length?`Masih ada ${queue.length} foto lagi`:'Mohon tunggu sebentar');
 await new Promise(r=>setTimeout(r,30));
 let cv=null;
 try{cv=await loadCanvas(f);const A=analyze(cv);curRes={cv,...A,ans:A.ans.slice()};
  closePop();showResult();toast('ok',`Terbaca! Nilai ${fmt(grade(curRes.ans,ex()).nilai)}`,'Periksa sebentar, lalu simpan.'+(queue.length?` Sisa ${queue.length} foto.`:''));autoName();$('idCard').scrollIntoView({behavior:'smooth',block:'start'});
  $('manualBox').style.display='none';}
 catch(err){
  if(cv)try{ // tetap tampilkan, minta atur 4 titik manual
   const W=cv.width,H=cv.height,cor=[{x:W*.2,y:H*.45},{x:W*.8,y:H*.45},{x:W*.2,y:H*.8},{x:W*.8,y:H*.8}];
   const A=analyze(cv,{cor,K:6.25,sp:W*.02,cands:[]});curRes={cv,...A,ans:A.ans.slice()};showResult();
   $('manualBox').style.display='block';drawManual();
   closePop();popup({type:'warn',title:'Belum terbaca otomatis',msg:err.message+'\n\nGeser 4 titik biru ke tengah bulatan 1-A, 41-D, 10-A, 50-D, atau foto ulang.',ok:'Atur manual'}).then(()=>$('manualBox').scrollIntoView({behavior:'smooth',block:'center'}));}catch(e2){cv=null;}
  if(!cv){curRes=null;$('result').style.display='none';closePop();popup({type:'err',title:'Foto tidak bisa dibuka',msg:err.message});}
  if(queue.length)$('skipBtn').hidden=false;}}

const VS=46; // piksel per satuan di tampilan lurus
function showResult(){
 const E=ex(),R=curRes;$('result').style.display='block';drawHead();
 const g=grade(R.ans,E);
 $('nilai').textContent=fmt(g.nilai);$('nilaiRing').style.setProperty('--v',g.nilai);
 const nm=$('fNama').value.trim(),kl=$('fKelas').value.trim(),ab=$('fAbsen').value.trim();
 $('rNama').textContent=(nm||'Tanpa nama')+(kl?' · '+kl:'')+(ab?' · No. '+ab:'');
 $('chips').innerHTML=[['ok','Benar',g.B],['no','Salah',g.S],['nil','Kosong',g.K],['dbl','Ganda',g.D],['bon','Bonus',g.Bo]].filter(c=>c[2]||c[0]!=='dbl'&&c[0]!=='bon').map(c=>`<span class="chip c-${c[0]}">${c[1]} ${c[2]}</span>`).join('');
 drawView(g);renderSens();
 $('qgrid').innerHTML=g.st.map((s,q)=>`<button class="q c-${s}" data-q="${q}">${q+1}<small>${R.ans[q]==='X'?'ganda':R.ans[q]||'–'}${s==='no'?' → '+esc(E.key[q]):''}</small></button>`).join('');}
function drawHead(){const R=curRes;$('headBox').hidden=!R;if(!R||R.head)return;
 const{H,K}=R.G,S=40,u0=-2.4,u1=2*K+.6,v0=-7.7,v1=-2.6,W=Math.round((u1-u0)*S),Hh=Math.round((v1-v0)*S);
 const c=$('headCv');c.width=W;c.height=Hh;const ctx=c.getContext('2d'),img=ctx.createImageData(W,Hh),o=img.data,src=R.P.d,SW=R.P.W,SH=R.P.H;
 for(let py=0;py<Hh;py++){const v=v0+py/S;for(let px=0;px<W;px++){let[x,y]=ap(H,u0+px/S,v);x=Math.round(x);y=Math.round(y);const k=(py*W+px)*4;
  if(x<0||y<0||x>=SW||y>=SH){o[k]=o[k+1]=o[k+2]=235;o[k+3]=255;continue;}const j=(y*SW+x)*4;o[k]=src[j];o[k+1]=src[j+1];o[k+2]=src[j+2];o[k+3]=255;}}
 ctx.putImageData(img,0,0);R.head=1;}
function renderSens(){document.querySelectorAll('#sens button').forEach(b=>b.classList.toggle('on',+b.dataset.l===LV));}
$('sens').onclick=e=>{const b=e.target.closest('button');if(!b)return;LV=+b.dataset.l;try{localStorage.setItem(LS+'-lv',LV);}catch(err){}renderSens();
 if(curRes&&curRes.D){const a=decide(curRes.D,LV);curRes.ans=a.slice();curRes.F=a.marks;showResult();toast('info','Dibaca ulang',`Kepekaan: ${b.textContent} · nilai ${fmt(grade(curRes.ans,ex()).nilai)}`,2500);}};
function drawView(g){
 const R=curRes,E=ex(),{H,K}=R.G,U=(L.blocks-1)*K+L.opts-1;
 const u0=-2.1,u1=U+.8,v0=-.8,v1=L.rows-.2,W=Math.round((u1-u0)*VS),Hh=Math.round((v1-v0)*VS);
 const c=$('view');c.width=W;c.height=Hh;const ctx=c.getContext('2d');
 if(!R.flat){const img=ctx.createImageData(W,Hh),o=img.data,s=R.P.d,SW=R.P.W,SH=R.P.H;
  for(let py=0;py<Hh;py++){const v=v0+py/VS;for(let px=0;px<W;px++){const u=u0+px/VS;let[x,y]=ap(H,u,v);x=Math.round(x);y=Math.round(y);const k=(py*W+px)*4;
   if(x<0||y<0||x>=SW||y>=SH){o[k]=o[k+1]=o[k+2]=235;o[k+3]=255;continue;}const j=(y*SW+x)*4;o[k]=s[j];o[k+1]=s[j+1];o[k+2]=s[j+2];o[k+3]=255;}}
  R.flat=img;}
 ctx.putImageData(R.flat,0,0);
 const col={ok:'#12B886',no:'#F03E3E',dbl:'#F59F00',nil:'#98A6B8',bon:'#7950F2'};
 const P=(u,v)=>[(u-u0)*VS,(v-v0)*VS];
 ctx.lineWidth=4;
 for(let q=0;q<L.maxQ;q++){const{b,r}=qPos(q);const inUse=q<E.n;
  if(!inUse){const[x,y]=P(b*K-.5,r);ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(x,y-VS*.5,VS*4,VS);continue;}
  const s=g.st[q],a=R.ans[q];
  if(s==='nil'||s==='bon'){const[x,y]=P(b*K+1.5,r);ctx.strokeStyle=col[s];ctx.setLineDash(s==='nil'?[6,5]:[]);ctx.beginPath();ctx.roundRect(x-VS*2.05,y-VS*.5,VS*4.1,VS,VS*.5);ctx.stroke();ctx.setLineDash([]);}
  for(let o=0;o<L.opts;o++){const[x,y]=P(b*K+o,r);
   const chosen=a===OPT[o]||(a==='X'&&R.F[q][o]);
   if(chosen&&s!=='bon'){ctx.strokeStyle=col[s==='dbl'?'dbl':s];ctx.beginPath();ctx.arc(x,y,VS*.47,0,7);ctx.stroke();}
   if(s==='no'&&E.key[q]===OPT[o]){ctx.strokeStyle=col.ok;ctx.setLineDash([5,4]);ctx.beginPath();ctx.arc(x,y,VS*.47,0,7);ctx.stroke();ctx.setLineDash([]);}}}}
$('view').onclick=e=>{if(!curRes)return;const c=$('view'),rc=c.getBoundingClientRect(),K=curRes.G.K;
 const u=-2.1+(e.clientX-rc.left)*c.width/rc.width/VS,v=-.8+(e.clientY-rc.top)*c.height/rc.height/VS;
 const r=Math.round(v);if(r<0||r>=L.rows)return;
 for(let b=0;b<L.blocks;b++){const o=Math.round(u-b*K);if(o>=0&&o<4&&Math.abs(u-b*K-o)<.5){const q=b*L.rows+r;if(q>=ex().n)return;
  curRes.ans[q]=curRes.ans[q]===OPT[o]?null:OPT[o];showResult();return;}}};
$('qgrid').onclick=e=>{const t=e.target.closest('.q');if(!t)return;const q=+t.dataset.q,a=curRes.ans[q];
 const seq=[null,'A','B','C','D'];const i=seq.indexOf(a===undefined||a==='X'?null:a);curRes.ans[q]=seq[(i+1)%5];showResult();};
let autoVal='';
const normK=k=>String(k||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function rosterKey(k){if(DB.rosters[k])return k;const n=normK(k);return n?Object.keys(DB.rosters).find(x=>normK(x)===n)||null:null;}
function nextAbsen(k,list){const done=new Set(DB.results.filter(r=>r.examId===cur&&normK(r.kelas)===normK(k)).map(r=>String(r.absen)));for(let i=1;i<=list.length;i++)if(!done.has(String(i)))return i;return list.length+1;}
function autoName(e){const fk=$('fKelas'),fa=$('fAbsen'),f=$('fNama');const key=rosterKey(fk.value.trim());const list=key&&DB.rosters[key];
 if(key&&e&&e.type==='change'&&fk.value!==key)fk.value=key;
 const kv=key||fk.value.trim();
 if(!fa.value.trim()&&kv){if(list)fa.value=nextAbsen(key,list);else{const ns=DB.results.filter(r=>r.examId===cur&&normK(r.kelas)===normK(kv)).map(r=>parseInt(r.absen)).filter(n=>n>0);if(ns.length)fa.value=Math.max(...ns)+1;}}
 const a=parseInt(fa.value);const v=list&&a>0&&list[a-1]?list[a-1]:'';
 if(!f.value.trim()||f.value===autoVal){f.value=v;autoVal=v;}f.classList.toggle('auto',!!v&&f.value===v);}
['fKelas','fAbsen'].forEach(id=>{$(id).addEventListener('input',autoName);$(id).addEventListener('change',autoName);});
$('fNama').addEventListener('input',()=>$('fNama').classList.remove('auto'));
['fNama','fKelas','fAbsen'].forEach(id=>$(id).addEventListener('input',()=>{if(curRes)showResult();}));

$('saveBtn').onclick=async()=>{if(!curRes)return;const E=ex();
 const kv=$('fKelas').value.trim(),rec0={kelas:rosterKey(kv)||kv,absen:$('fAbsen').value.trim()};$('fKelas').value=rec0.kelas;
 const dup=rec0.absen&&DB.results.find(r=>r.examId===E.id&&normK(r.kelas)===normK(rec0.kelas)&&String(r.absen)===rec0.absen);
 if(dup&&reRec&&dup.id===reRec.id){DB.results=DB.results.filter(r=>r!==dup);push('deleteResult',{id:dup.id});}
 else if(dup){if(!await popup({type:'warn',title:'Absen sudah ada',msg:`${rec0.kelas} no. ${rec0.absen} sudah dikoreksi (${dup.nama||'tanpa nama'}, nilai ${fmt(grade(dup.ans.map(a=>a||null),E).nilai)}).\nGanti dengan lembar ini?`,ok:'Ganti',cancel:'Batal'}))return;DB.results=DB.results.filter(r=>r!==dup);push('deleteResult',{id:dup.id});}
 const rec={id:uid(),examId:E.id,nama:$('fNama').value.trim(),kelas:rec0.kelas,absen:rec0.absen,ans:curRes.ans.slice(0,L.maxQ).map(a=>a||''),t:Date.now()};
 DB.results.push(rec);push('addResult',rec);
 toast('ok','Tersimpan ke rekap',`${rec.nama||'Tanpa nama'}${rec.kelas?' · '+rec.kelas:''} — nilai ${fmt(grade(curRes.ans,E).nilai)}`);
 const wasRe=reRec&&dup&&dup.id===reRec.id;reRec=null;
 $('fNama').value='';autoVal='';const n=parseInt($('fAbsen').value);$('fAbsen').value=wasRe?'':isNaN(n)?'':n+1;autoName();$('headBox').hidden=true;
 $('result').style.display='none';curRes=null;renderKelas();renderRekap();
 if(wasRe){tab('rekap');}else if(queue.length)nextInQueue();else if(src==='cam'&&!dup){try{$('camIn').click();}catch(e){}}else window.scrollTo({top:0,behavior:'smooth'});};

// ----- atur manual -----
let drag=-1,mScale=1;
$('manualBtn').onclick=()=>{const b=$('manualBox');b.style.display=b.style.display==='block'?'none':'block';if(b.style.display==='block')drawManual();};
function corners(){const{H,K}=curRes.G,U=(L.blocks-1)*K+3;return[[0,0],[U,0],[0,9],[U,9]].map(([u,v])=>{const[x,y]=ap(H,u,v);return{x,y};});}
function drawManual(){const c=$('mcv'),cv=curRes.cv;c.width=cv.width;c.height=cv.height;const ctx=c.getContext('2d');ctx.drawImage(cv,0,0);
 const{H,K}=curRes.G;mScale=c.width/c.getBoundingClientRect().width;
 ctx.fillStyle='rgba(30,136,229,.35)';for(const[u,v]of gridPts(K)){const[x,y]=ap(H,u,v);ctx.beginPath();ctx.arc(x,y,3*mScale,0,7);ctx.fill();}
 const lb=['1-A','41-D','10-A','50-D'];corners().forEach((p,i)=>{ctx.strokeStyle='#fff';ctx.lineWidth=3*mScale;ctx.fillStyle='rgba(30,136,229,.85)';
  ctx.beginPath();ctx.arc(p.x,p.y,14*mScale,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font=`bold ${13*mScale}px sans-serif`;ctx.fillText(lb[i],p.x+16*mScale,p.y-12*mScale);});}
const mpos=e=>{const c=$('mcv'),rc=c.getBoundingClientRect();return{x:(e.clientX-rc.left)*c.width/rc.width,y:(e.clientY-rc.top)*c.height/rc.height};};
$('mcv').addEventListener('pointerdown',e=>{const p=mpos(e),cs=corners();let bd=1e9;cs.forEach((c,i)=>{const d=Math.hypot(c.x-p.x,c.y-p.y);if(d<bd){bd=d;drag=i;}});
 if(bd>60*mScale)drag=-1;else $('mcv').setPointerCapture(e.pointerId);});
$('mcv').addEventListener('pointermove',e=>{if(drag<0)return;const p=mpos(e),cs=corners();cs[drag]=p;
 const H=H4(curRes.G.K,cs);if(H){curRes.G.H=H;drawManual();}});
$('mcv').addEventListener('pointerup',()=>{if(drag<0)return;drag=-1;
 const A=analyze(curRes.cv,{cor:corners(),K:curRes.G.K,sp:curRes.G.sp,cands:curRes.G.cands});
 Object.assign(curRes,{P:A.P,G:A.G,F:A.F,ans:A.ans,flat:null});showResult();drawManual();});

// ================== UI KUNCI ==================
function renderKey(){const E=ex();$('kName').value=E.name;$('kN').value=E.n;
 let h='';for(let q=0;q<E.n;q++){h+=`<div class="kr${E.bonus[q]?' bonus':''}"><span class="n">${q+1}</span>${[...OPT].map(o=>`<button class="op${E.key[q]===o?' on':''}" data-q="${q}" data-o="${o}">${o}</button>`).join('')}<button class="bn${E.bonus[q]?' on':''}" data-q="${q}" data-b="1">Bonus</button></div>`;}
 $('keyRows').innerHTML=h;}
let keyTimer;const saveExam=()=>{delete ex().def;saveLocal();clearTimeout(keyTimer);keyTimer=setTimeout(()=>push('saveExam',ex()),800);};
$('keyRows').onclick=e=>{const t=e.target.closest('button');if(!t)return;const E=ex(),q=+t.dataset.q;
 if(t.dataset.b)E.bonus[q]=!E.bonus[q];else E.key[q]=t.dataset.o;renderKey();saveExam();};
$('kName').oninput=e=>{ex().name=e.target.value;renderExamSel();saveExam();};
$('kN').onchange=e=>{ex().n=Math.max(1,Math.min(50,parseInt(e.target.value)||40));renderKey();saveExam();renderRekap();};
$('keyFile').onchange=$('keyCam').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;loading('Membaca kunci jawaban…');
 try{const cv=await loadCanvas(f);const A=analyze(cv);const E=ex();let bon=[],dbl=[];
  for(let q=0;q<E.n;q++){const a=A.ans[q];if(!a){E.bonus[q]=true;bon.push(q+1);}else if(a==='X'){dbl.push(q+1);}else{E.key[q]=a;E.bonus[q]=false;}}
  renderKey();saveExam();closePop();popup({type:dbl.length?'warn':'ok',title:'Kunci terbaca',msg:`Bonus: ${bon.join(', ')||'-'}${dbl.length?'\nGanda (isi manual): '+dbl.join(', '):''}\n\nMohon dicek sekali lagi.`});}
 catch(err){closePop();popup({type:'err',title:'Kunci tidak terbaca',msg:err.message});}};
$('examDel').onclick=async()=>{if(DB.exams.length<2){popup({type:'info',title:'Tidak bisa dihapus',msg:'Minimal harus ada satu ujian.'});return;}const E=ex();
 const n=DB.results.filter(r=>r.examId===E.id).length;if(!await popup({type:'del',title:'Hapus ujian?',msg:`"${E.name}" beserta ${n} nilai akan dihapus permanen.`,ok:'Hapus',cancel:'Batal',danger:true}))return;
 if(!await adminOp('deleteExam',{id:E.id}))return;DB.exams=DB.exams.filter(x=>x.id!==E.id);DB.results=DB.results.filter(r=>r.examId!==E.id);cur=DB.exams[0].id;saveLocal();renderAll();toast('ok','Ujian dihapus',E.name);};

// ================== UJIAN ==================
function renderExamSel(){$('examSel').innerHTML=DB.exams.map(e=>`<option value="${esc(e.id)}"${e.id===cur?' selected':''}>${esc(e.name)} (${Number(e.n)||0} soal)</option>`).join('');}
$('examSel').onchange=e=>{cur=e.target.value;saveLocal();renderAll();if(curRes)showResult();};
$('examNew').onclick=async()=>{const nm=await popup({type:'ask',title:'Ujian baru',msg:'Nama ujian atau mapel, mis. IPA Kelas VIII.',input:{placeholder:'Nama ujian'},ok:'Buat',cancel:'Batal'});if(!nm)return;const E=mkExam(nm.trim(),40,'');DB.exams.push(E);cur=E.id;push('saveExam',E);renderAll();tab('kunci');};

// ================== REKAP ==================
function rows(){const E=ex(),k=$('rKelas').value;let R=DB.results.filter(r=>r.examId===E.id&&(!k||normK(r.kelas)===normK(k))).map(r=>({...r,g:grade(r.ans.map(a=>a||null),E)}));
 const s=$('rSort').value;R.sort(s==='nilai'?(a,b)=>b.g.nilai-a.g.nilai:s==='nama'?(a,b)=>a.nama.localeCompare(b.nama):(a,b)=>(a.kelas.localeCompare(b.kelas))||((parseInt(a.absen)||999)-(parseInt(b.absen)||999)));return R;}
// ---- pilih kelas: daftar pilihan (dropdown), plus "Kelas lain" untuk mengetik ----
let KLS=[];
function syncKelasSel(){const sel=$('fKelasSel'),inp=$('fKelas'),v=inp.value.trim(),key=v?(rosterKey(v)||v):'';
 sel.innerHTML='<option value="">— Pilih kelas —</option>'+KLS.map(k=>`<option value="${esc(k)}">${esc(k)}${DB.rosters[k]?` (${DB.rosters[k].length} siswa)`:''}</option>`).join('')+'<option value="__lain">✎ Kelas lain / ketik baru…</option>';
 const known=KLS.includes(key);sel.value=known?key:(v||!KLS.length?'__lain':'');inp.hidden=!(sel.value==='__lain');if(known&&inp.value!==key)inp.value=key;}
function pilihKelas(){const sel=$('fKelasSel'),inp=$('fKelas');
 if(sel.value==='__lain'){inp.hidden=false;inp.value='';inp.focus();}else{inp.hidden=true;inp.value=sel.value;}
 $('fAbsen').value='';$('fNama').value='';autoVal='';
 inp.dispatchEvent(new Event('input'));inp.dispatchEvent(new Event('change'));}
function renderKelas(){const E=ex(),ks=[...new Set([...DB.results.filter(r=>r.examId===E.id).map(r=>rosterKey(r.kelas)||r.kelas),...Object.keys(DB.rosters)].filter(Boolean))].sort();
 const all=[...new Set([...DB.results.map(r=>r.kelas),...Object.keys(DB.rosters)].filter(Boolean))].sort();
 $('kelasList').innerHTML=all.map(k=>`<option value="${esc(k)}">`).join('');
 KLS=[...new Set([...Object.keys(DB.rosters),...all.map(k=>rosterKey(k)||k)])].sort((a,b)=>a.localeCompare(b,'id',{numeric:true}));syncKelasSel();
 const v=$('rKelas').value;$('rKelas').innerHTML='<option value="">Semua kelas</option>'+ks.map(k=>`<option${k===v?' selected':''}>${esc(k)}</option>`).join('');}
function renderRekap(){const E=ex(),R=rows();
 const k=$('rKelas').value,ro=k&&DB.rosters[k];$('missCard').hidden=!ro;
 if(ro){const done=new Set(DB.results.filter(r=>r.examId===E.id&&normK(r.kelas)===normK(k)).map(r=>String(r.absen)));const m=ro.map((n,i)=>[i+1,n]).filter(([i])=>!done.has(String(i)));
  $('miss').innerHTML=m.length?m.map(([i,n])=>`<span class="chip c-nil">${i}. ${esc(n)}</span>`).join(''):'<span class="chip c-ok">Semua sudah dikoreksi</span>';}
 const ns=R.map(r=>r.g.nilai),avg=ns.length?ns.reduce((a,b)=>a+b,0)/ns.length:0;
 $('stats').innerHTML=[['Siswa',R.length],['Rata-rata',fmt(Math.round(avg*100)/100)],['Tertinggi',ns.length?fmt(Math.max(...ns)):'-'],['Terendah',ns.length?fmt(Math.min(...ns)):'-']].map(s=>`<div class="stat"><b>${s[1]}</b><span>${s[0]}</span></div>`).join('');
 $('tbl').innerHTML='<tr><th>Nama</th><th>Kelas</th><th class="num">Abs</th><th class="num">B</th><th class="num">S</th><th class="num">K</th><th class="num">Nilai</th><th></th><th class="delc"></th></tr>'+
  (R.length?R.map((r,i)=>`<tr><td>${esc(r.nama)||'<i>tanpa nama</i>'}</td><td>${esc(r.kelas)}</td><td class="num">${esc(r.absen)}</td><td class="num">${r.g.B+r.g.Bo}</td><td class="num">${r.g.S+r.g.D}</td><td class="num">${r.g.K}</td><td class="num"><b>${fmt(r.g.nilai)}</b></td><td><button class="ulang" data-id="${esc(r.id)}" aria-label="Foto ulang">📷 Ulang</button></td><td class="delc"><button class="del" data-id="${esc(r.id)}" aria-label="Hapus">✕</button></td></tr>`).join(''):'<tr><td colspan="9" style="color:var(--mut)">Belum ada nilai untuk ujian ini.</td></tr>');
 let h='';for(let q=0;q<E.n;q++){const c=R.filter(r=>['ok','bon'].includes(r.g.st[q])).length,p=R.length?Math.round(c/R.length*100):0;
  h+=`<div class="bar${R.length&&p<50?' low':''}"><b>${q+1}</b><i><em style="width:${p}%"></em></i><span>${R.length?p+'%':'-'}</span></div>`;}
 $('bars').innerHTML=h;}
let reRec=null;
$('tbl').addEventListener('click',async e=>{const u=e.target.closest('.ulang');if(!u)return;const r=DB.results.find(x=>x.id===u.dataset.id);if(!r)return;
 const old=fmt(grade(r.ans.map(a=>a||null),ex()).nilai);
 if(!await popup({type:'warn',title:'Koreksi ulang?',msg:`${r.nama||'Tanpa nama'} · ${r.kelas} · no. ${r.absen}\nNilai lama ${old} akan diganti dengan hasil foto baru setelah disimpan.`,ok:'Ya, foto ulang',cancel:'Batal'}))return;
 reRec=r;queue=[];tab('koreksi');$('fKelas').value=r.kelas;syncKelasSel();$('fAbsen').value=r.absen;$('fNama').value=r.nama;autoVal='';$('fNama').classList.remove('auto');
 $('result').style.display='none';curRes=null;window.scrollTo({top:0});
 toast('info','Foto ulang: '+(r.nama||'tanpa nama'),`${r.kelas} · no. ${r.absen} — nilai lama ${old}`,4000);
 try{$('camIn').click();}catch(err){}});
$('tbl').onclick=async e=>{const b=e.target.closest('.del');if(!b)return;const r=DB.results.find(x=>x.id===b.dataset.id);
 if(!await popup({type:'del',title:'Hapus nilai?',msg:`${r.nama||'Tanpa nama'}${r.kelas?' · '+r.kelas:''} — nilai ${fmt(grade(r.ans.map(a=>a||null),ex()).nilai)}`,ok:'Hapus',cancel:'Batal',danger:true}))return;DB.results=DB.results.filter(x=>x!==r);push('deleteResult',{id:r.id});renderKelas();renderRekap();};
$('rKelas').onchange=renderRekap;$('rSort').onchange=renderRekap;
$('xlsBtn').onclick=async()=>{const E=ex(),R=rows();if(!window.XLSX){popup({type:'warn',title:'Sebentar…',msg:'Modul Excel belum termuat. Coba tekan lagi beberapa detik lagi.'});return;}
 if(!R.length){popup({type:'info',title:'Belum ada nilai',msg:'Belum ada nilai untuk ujian/kelas ini.'});return;}
 if(!await popup({type:'warn',title:'Sebelum unduh nilai',msg:`${R.length} siswa · ${E.name}${$('rKelas').value?' · '+$('rKelas').value:''}\n\nPastikan hasil koreksi sudah benar dan akurat dengan UJI PETIK: cocokkan manual beberapa LJK (mis. 3–5 lembar) dengan hasil di aplikasi.\n\nDisclaimer: SiKoreksi adalah alat bantu untuk mempercepat pekerjaan Anda, namun SiKoreksi juga bisa membuat kesalahan (mis. arsiran tipis, coretan, tipex, foto buram). Tanggung jawab nilai akhir tetap pada guru.`,ok:'Saya mengerti, unduh',cancel:'Cek lagi'}))return;
 const head=['No','Nama','Kelas','No. Absen','Benar','Salah','Kosong','Ganda','Bonus','Nilai',...Array.from({length:E.n},(_,i)=>String(i+1))];
 const key=['','KUNCI','','','','','','','','',...Array.from({length:E.n},(_,i)=>E.bonus[i]?'BONUS':E.key[i]||'')];
 const data=[head,key,...R.map((r,i)=>[i+1,r.nama,r.kelas,r.absen,r.g.B,r.g.S,r.g.K,r.g.D,r.g.Bo,r.g.nilai,...r.ans.slice(0,E.n).map(a=>a==='X'?'ganda':a||'')])];
 const ws=XLSX.utils.aoa_to_sheet(data);ws['!cols']=[{wch:4},{wch:26},{wch:8},{wch:8}];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Nilai');
 const k=$('rKelas').value;toast('ok','Excel diunduh',`${R.length} siswa`);XLSX.writeFile(wb,`Nilai ${E.name}${k?' '+k:''}.xlsx`.replace(/[\\/:*?"<>|]/g,'-'));};
$('bakBtn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(DB,null,1)],{type:'application/json'}));a.download='backup-koreksi-ljk.json';a.click();};
$('resFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>8e6)throw 0;const d=cleanDB(JSON.parse(await f.text()));if(!d.exams.length)throw 0;
 if(!await popup({type:'warn',title:'Pulihkan backup?',msg:`Isi backup: ${d.exams.length} ujian, ${d.results.length} nilai, ${Object.keys(d.rosters).length} kelas.\nSemua data sekarang akan DIGANTI dengan isi backup ini.`,ok:'Pulihkan',cancel:'Batal',danger:true}))return;
 const body={exams:d.exams,results:d.results,rosters:d.rosters};
 if(online){if(!await adminOp('replace',body))return;}else{DB={...body,deleted:[]};saveLocal();}
 cur=DB.exams[0].id;renderAll();toast('ok','Backup dipulihkan',`${d.results.length} nilai, ${d.exams.length} ujian`);}catch(err){popup({type:'err',title:'File tidak valid',msg:'Pilih file backup-koreksi-ljk.json yang benar.'});}};

// ================== SISWA ==================
function renderSiswa(){const ks=Object.keys(DB.rosters).sort();
 $('sList').innerHTML=ks.length?ks.map(k=>`<button class="chip" style="background:var(--p);border:0" data-k="${esc(k)}">${esc(k)} · ${DB.rosters[k].length} siswa</button>`).join(''):'<span class="hint">Belum ada. Isi kelas & tempel nama di atas.</span>';}
$('sList').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;$('sKelas').value=b.dataset.k;$('sNames').value=DB.rosters[b.dataset.k].join('\n');};
$('sKelas').addEventListener('change',()=>{const l=DB.rosters[$('sKelas').value.trim()];if(l)$('sNames').value=l.join('\n');});
$('sSave').onclick=async()=>{const k=$('sKelas').value.trim();const names=$('sNames').value.split(/\r?\n/).map(x=>x.split('\t').filter(c=>/[a-z]/i.test(c)).sort((a,b)=>b.length-a.length)[0]||'').map(x=>x.trim()).filter(Boolean);
 if(!k){popup({type:'info',title:'Kelas belum diisi',msg:'Isi nama kelas dulu, mis. IX-A.'});return;}
 if(!names.length){popup({type:'info',title:'Daftar kosong',msg:'Tempel nama siswa, satu nama per baris.'});return;}
 const ada=DB.rosters[k];
 if(!await popup({type:'ask',title:'Sudah yakin?',msg:`Kelas: ${k}\nJumlah: ${names.length} siswa\nNo. 1: ${names[0]}\nNo. ${names.length}: ${names[names.length-1]}\n\nApakah Anda sudah yakin urutan nama siswa SAMA dengan urutan LJK (no. absen) dan nama kelas sudah benar?`+(ada?`\n\n⚠ Daftar ${k} yang lama (${ada.length} siswa) akan diganti.`:''),ok:'Ya, sudah yakin',cancel:'Cek lagi'}))return;
 DB.rosters[k]=names;push('saveRoster',{kelas:k,names});renderSiswa();renderKelas();renderRekap();autoName();
 toast('ok','Daftar siswa tersimpan',`${k} · ${names.length} siswa`);};
$('sDel').onclick=async()=>{const k=$('sKelas').value.trim();if(!DB.rosters[k])return;
 if(!await popup({type:'del',title:'Hapus daftar siswa?',msg:`Daftar ${k} (${DB.rosters[k].length} siswa) dihapus. Nilai yang sudah ada tetap aman.`,ok:'Hapus',cancel:'Batal',danger:true}))return;
 if(online&&!await adminOp('deleteRoster',{kelas:k}))return;delete DB.rosters[k];saveLocal();$('sNames').value='';renderSiswa();renderKelas();renderRekap();};

// ================== KELOLA (tombol hapus disembunyikan) ==================
function setKelola(on){document.body.classList.toggle('kelola',on);document.querySelectorAll('.kel').forEach(b=>b.textContent=on?'✓ Selesai kelola':'🔒 Kelola / hapus');}
document.addEventListener('click',async e=>{if(!e.target.closest('.kel'))return;
 if(document.body.classList.contains('kelola')){setKelola(false);return;}
 if(await popup({type:'warn',title:'Buka mode hapus?',msg:'Tombol hapus akan muncul. Data yang dihapus tidak bisa dikembalikan.\nPastikan sudah Backup bila perlu.',ok:'Ya, buka',cancel:'Batal',danger:true}))setKelola(true);});

$('outBtn').onclick=async()=>{
 if(!await popup({type:pending?'warn':'lock',title:'Keluar dari aplikasi?',msg:(pending?'⚠ Masih ada data yang BELUM terkirim ke server dan akan hilang dari HP ini.\n\n':'Semua data aman di server.\n')+'PIN dan data di HP ini dihapus. Untuk masuk lagi perlu PIN.',ok:'Keluar',cancel:'Batal',danger:true}))return;
 try{[LS,LS+'-pin',LS+'-pin2',LS+'-cur',LS+'-kelas'].forEach(k=>localStorage.removeItem(k));ADMIN='';PIN='';}catch(e){}
 location.reload();};

// ================== TAB ==================
function tab(t){setKelola(false);document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+t));}
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t);};
function renderAll(){renderExamSel();renderKey();renderKelas();renderRekap();renderSiswa();}

loadLocal();renderAll();
// ---- info awal (sekali) + peringatan browser dalam aplikasi ----
const inApp=/FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)|TikTok/i.test(navigator.userAgent);
const INFO=`• SiKoreksi berjalan optimal di Google Chrome versi terbaru (HP Android atau laptop).
• Jangan buka dari dalam WhatsApp/Instagram/Facebook: kamera sering tidak bisa. Ketuk titik tiga → "Buka di Chrome".
• Izinkan akses kamera saat diminta.
• Foto LJK di tempat terang, dari atas, tanpa bayangan; nomor 1–50 masuk semua.
• Perlu internet agar nilai tersimpan ke server. Tanpa internet, nilai aman di HP dan dikirim otomatis saat tersambung.
• Jangan hapus data/riwayat Chrome sebelum tulisan pojok kanan atas "☁ Tersimpan di server".
• Lakukan uji petik: cocokkan manual beberapa LJK sebelum nilai dipakai.
• Bisa dipasang seperti aplikasi: Chrome → titik tiga → "Tambahkan ke layar utama".`;
function showInfo(){return popup({type:inApp?'warn':'info',title:inApp?'Buka di Chrome dulu':'Selamat datang di SiKoreksi',msg:(inApp?'Sepertinya Anda membuka dari dalam aplikasi lain (WhatsApp/IG/FB). Kamera bisa tidak jalan.\n\n':'')+INFO,ok:'Mengerti'});}
$('infoBtn').onclick=()=>showInfo();
(async()=>{let seen=false;try{seen=localStorage.getItem(LS+'-info')==='1';}catch(e){}
 if(!seen||inApp){await showInfo();try{localStorage.setItem(LS+'-info','1');}catch(e){}}
 pull();})();
try{$('fKelas').value=localStorage.getItem(LS+'-kelas')||'';}catch(e){}
$('fKelasSel').addEventListener('change',pilihKelas);syncKelasSel();
autoName();
$('fKelas').addEventListener('change',e=>{try{localStorage.setItem(LS+'-kelas',e.target.value);}catch(err){}});
window.__omr={analyze,loadCanvas,grade,decide};
}
