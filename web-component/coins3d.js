/* Твёрдые монеты на чистом WebGL. Ортокамера: форма не искажается. 1 единица = 1 px.
   Фактура — исправленный оригинал 14004:76089 (texture.py): в покое монета совпадает с ним. При повороте пиксели едут вместе
   с формой, свет меняется отношением «сейчас / в покое». Чего на оригинале не видно (скрытые стенки), дорисовывает формула. */
export const createCoins=(canvas,w,h,cx,cy,ratio,img)=>{
const H=.135,RIM=.12,DEEP=.1,SR=.635,SI=.33,TOP=.035,PI=Math.PI; // в радиусах: полтолщины, борт, глубина поля, лучи звезды, выход звезды над бортом
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)throw 0;
const V=[],I=[];let base=0;
const vert=(x,y,z,nx,ny,nz,k)=>{const l=Math.hypot(nx,ny,nz)||1;V.push(x,y,z,nx/l,ny/l,nz/l,k)};
const strip=(rows,n)=>{for(let r=0;r<rows-1;r++)for(let i=0;i<n;i++){const a=base+r*(n+1)+i,b=a+n+1;I.push(a,b,a+1,a+1,b,b+1)}base+=rows*(n+1)};
/* тело: профиль [r,z,nr,nz,вид]; вид 0 — борт и гурт, 1 — поле, 2 — стенка углубления */
{const p=[],f=H-DEEP,ri=1-RIM,b=.042,arc=(c,z,r,a0,a1,k)=>{for(let i=0;i<=7;i++){const a=a0+(a1-a0)*i/7;p.push([c+Math.cos(a)*r,z+Math.sin(a)*r,Math.cos(a),Math.sin(a),k])}};
 p.push([0,f,0,1,1],[ri-.03,f,0,1,1],[ri-.03,f,-1,.3,2],[ri,H-b,-1,.1,2]);arc(ri+b,H-b,b,PI,PI/2,0);arc(1-b,H-b,b,PI/2,0,0);
 const m=p.length;for(let i=m-1;i>=0;i--){const q=p[i];p.push([q[0],-q[1],q[2],-q[3],q[4]])}
 const n=112;for(const q of p)for(let i=0;i<=n;i++){const a=i/n*2*PI,c=Math.cos(a),s=Math.sin(a);vert(c*q[0],s*q[0],q[1],c*q[2],s*q[2],q[3],q[4])}strip(p.length,n)}
/* контур звезды со скруглёнными лучами */
const out=[];{const P=[];for(let i=0;i<10;i++){const a=PI/2+i*PI/5,q=i%2?SI:SR;P.push([Math.cos(a)*q,Math.sin(a)*q])}
 for(let i=0;i<10;i++){const c=P[i],a=P[(i+9)%10],n=P[(i+1)%10],k=i%2?.15:.25,m=(u,v)=>[u[0]+(v[0]-u[0])*k,u[1]+(v[1]-u[1])*k],s=m(c,a),e=m(c,n);
  for(let j=0;j<=7;j++){const t=j/7,g=1-t;out.push([g*g*s[0]+2*g*t*c[0]+t*t*e[0],g*g*s[1]+2*g*t*c[1]+t*t*e[1]])}}
 const L=out.length;out.forEach((q,i)=>{const a=out[(i+L-1)%L],b=out[(i+1)%L],d=Math.hypot(b[0]-a[0],b[1]-a[1]);q.n=[(b[1]-a[1])/d,-(b[0]-a[0])/d]})}
for(const sd of[1,-1]){ // обе стороны
 const f=H-DEEP,t=H+TOP,b=.058,n=out.length,rows=[[0,f,1,0],[0,t-b,1,0]];for(let i=1;i<=7;i++){const a=i/7*PI/2;rows.push([b*(1-Math.cos(a)),t-b+b*Math.sin(a),Math.cos(a),Math.sin(a)])}
 for(const r of rows)for(let i=0;i<=n;i++){const q=out[i%n];vert((q[0]-q.n[0]*r[0])*sd,q[1]-q.n[1]*r[0],r[1]*sd,q.n[0]*r[2]*sd,q.n[1]*r[2],r[3]*sd,3)}
 strip(rows.length,n);const c=base;vert(0,0,t*sd,0,0,sd,3);for(let i=0;i<=n;i++){const q=out[i%n];vert((q[0]-q.n[0]*b)*sd,q[1]-q.n[1]*b,t*sd,0,0,sd,3)}
 for(let i=0;i<n;i++)I.push(c,c+1+i,c+2+i);base+=n+2;
 for(let k=0;k<10;k++){const a=PI/2+PI/5*(k+.5),x=Math.cos(a)*.7,y=Math.sin(a)*.7,R=.036;
  for(let j=0;j<=6;j++)for(let i=0;i<=14;i++){const u=j/6*PI/2,v=i/14*2*PI,nx=Math.cos(u)*Math.cos(v),ny=Math.cos(u)*Math.sin(v),nz=Math.sin(u);vert((x+nx*R)*sd,y+ny*R,(f+nz*R)*sd,nx*sd,ny,nz*sd,4)}strip(7,14)}
}
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;attribute float k;uniform mat3 Q;uniform vec4 T;uniform vec4 C;uniform float S;varying vec3 P,N,W,O;varying float K;
void main(){P=p;O=p;if(k>2.5){float g=p.z<0.?-1.:1.;P.z=g*(${(H-DEEP).toFixed(3)}+(abs(p.z)-${(H-DEEP).toFixed(3)})*mix(1.,.5,S));}N=n;K=k;W=Q*P;vec3 s=W*T.w+vec3(T.xy,T.z);gl_Position=vec4((s.x+C.x)*C.z-1.,(s.y-C.y)*C.w+1.,-s.z/2000.,1.);}`));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision highp float;varying vec3 P,N,W,O;uniform sampler2D M;uniform mat3 Z;uniform float A;varying float K;uniform mat3 Q;uniform float R,S;
const vec3 L=vec3(-.503,.503,.704);
float star(vec2 p){const vec2 a=vec2(.809017,-.587785),b=vec2(-.809017,-.587785);p.x=abs(p.x);p-=2.*max(dot(a,p),0.)*a;p-=2.*max(dot(b,p),0.)*b;p.x=abs(p.x);p.y-=${SR.toFixed(3)};
 vec2 e=${(SI/SR).toFixed(4)}*vec2(.587785,.809017)-vec2(0.,1.);float h=clamp(dot(p,e)/dot(e,e),0.,${SR.toFixed(3)});return length(p-e*h)*sign(p.y*e.x-p.x*e.y);}
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
vec3 ramp(float t){vec3 c=mix(vec3(.50,.16,.02),vec3(.68,.31,.03),smoothstep(0.,.2,t));c=mix(c,vec3(.80,.50,.16),smoothstep(.2,.37,t));c=mix(c,vec3(.875,.64,.30),smoothstep(.37,.54,t));
 c=mix(c,vec3(.945,.79,.445),smoothstep(.54,.72,t));c=mix(c,vec3(.98,.915,.615),smoothstep(.72,.89,t));return mix(c,vec3(.995,.985,.82),smoothstep(.89,1.03,t));}
/* плавный свет для отношения: лампа слева сверху и широкий блик */
float soft(vec3 v,vec3 w){float d=dot(v,L);return .47+.30*pow(max(d,0.),2.)+.13*dot(w.xy,vec2(-.8,.42))+.20*pow(max(dot(reflect(vec3(0,0,-1),v),normalize(vec3(-.62,.68,.39))),0.),5.);}
void main(){vec3 n=normalize(N),v=normalize(Q*n);float d=dot(v,L),nz=abs(n.z),sd=P.z<0.?-1.:1.;
 vec3 lo=L*Q;float lz=max(lo.z*sd,.3);
 float slope=K>2.5&&K<3.5?.80:.29;
 float pos=dot(W.xy,vec2(-.82,.40))*slope; // мягкая лампа слева сверху: перелив по плоскости
 float face=.485+.07*S-(K>2.5?.075:.015)*(1.-S)+.31*pow(max(d,0.),2.5)*(1.-.45*S)+pos*(1.+.3*S);
 float az=atan(v.y,v.x),band=.62*sin(az*4.+2.9)+.28*sin(az*9.+1.2)+.10*sin(az*19.);
 float hz=abs(P.z)/${H.toFixed(3)};
 float wall=.53+.32*band+.14*max(d,0.)+.10*(1.-hz*hz)-.05;
 float inw=smoothstep(-.15,.8,d);
 if(K>1.5)wall=mix(.23,K>2.5?.66:1.,inw);
 /* кромка: от лица к стенке отражение идёт свет → тёмная линия → блик → стенка */
 float x=1.-nz,lit=smoothstep(-.05,.62,dot(normalize(vec3(v.xy,.0001)).xy,normalize(L.xy)));
 float dark=mix(mix(.10,.60,lit),face,.45*S),glow=mix(K>1.5?.60:.72,1.04,lit);
 float t=mix(face,dark,smoothstep(.002,.075,x));t=mix(t,glow,smoothstep(.20,.42,x));t=mix(t,wall,smoothstep(.45,.80,x));
 if(K>3.5){t=.10+.62*smoothstep(-.25,.95,d)+.42*pow(max(dot(reflect(vec3(0,0,-1),v),normalize(vec3(-.5,.6,.62))),0.),22.);t=mix(t,face,.72*S);}
 float o=1.;
 if(K>.5&&K<1.5){vec2 q=P.xy,s=lo.xy/lz;float a=star(q),b=star(q+s*.075);
  o-=.26*(1.-smoothstep(-.05,.12,b))+.34*(1.-smoothstep(0.,.055,a));
  float e=${(1-RIM).toFixed(3)}-length(q),g=${(1-RIM).toFixed(3)}-length(q+s*.03);o-=.24*(1.-smoothstep(-.03,.10,g))+.30*(1.-smoothstep(.02,.075,e));
  for(int i=0;i<10;i++){float w=1.570796+.628319*(float(i)+.5);vec2 c=vec2(cos(w),sin(w))*.7;o-=.34*(1.-.75*S)*(1.-smoothstep(.025,.066,length(q+s*.02-c)));}
 }
 if(K>1.5&&K<2.5)o-=.12;
 if(K>2.5&&K<3.5)o-=.10*smoothstep(${H.toFixed(3)},${(H-DEEP).toFixed(3)},abs(P.z));
 t=t*max(o,.3);
 float gr=(1.-S)*smoothstep(40.,110.,R)*(K<1.5?1.:.22); // зерно видно только на крупной монете
 vec2 u=nz>.5?P.xy*70.:vec2(atan(P.y,P.x)*40.,P.z*40.),g2=normalize(lo.xy+.001)*.55*sd;
 t+=gr*((ns(u)-ns(u+g2))*.085+(ns(u*2.1)-ns(u*2.1+g2))*.10)*(nz>.5?1.:.35);
 vec3 col=ramp(t);if(K<1.5||K>2.5)col=mix(col,vec3(.52,.33,.09),.55*(1.-.7*S)*(1.-lit)*smoothstep(.01,.08,x)*(1.-smoothstep(.17,.32,x))*(K>3.5?0.:1.)); // тонкая оливковая линия на кромке
 float hot=smoothstep(.16,.36,x)*(K>1.5?.85:.45)*(1.-smoothstep(.6,.95,t));
 col*=mix(vec3(1.),vec3(1.05,.90,.42),hot); /* фактура: оборотная сторона — та же, скрытый гурт — отражение видимого */
 vec3 o0=O,n0=n;if(o0.z<0.&&!(K<.5&&nz<.5)){o0=vec3(-o0.x,o0.y,-o0.z);n0=vec3(-n0.x,n0.y,-n0.z);}
 vec3 e=vec3(0,0,1)*Z,mm=vec3(normalize(e.xy),0.);
 bool side=(K<.5&&nz<.9)||(K>1.5&&K<2.5);
 if(A>.12&&side&&dot(n0,e)<.04){float f=dot(n0,mm)*2.;if(dot(n0.xy,mm.xy)<0.){n0-=mm*f;o0-=mm*2.*dot(o0,mm);}}
 vec3 v0=normalize(Z*n0),w0=Z*o0;float see=smoothstep(.0,.16,v0.z);
 vec2 ev=e.xy/e.z;
 if(K>.5&&K<1.5){float hh=${(DEEP+TOP).toFixed(3)};float c1=min(star(o0.xy+ev*hh),min(star(o0.xy+ev*hh*.66),star(o0.xy+ev*hh*.33)));
  see*=smoothstep(-.004,.014,c1)*smoothstep(-.004,.012,${(1-RIM).toFixed(3)}-length(o0.xy+ev*${DEEP.toFixed(3)}));}
 vec2 uv=(vec2(141.5,137.5)+vec2(w0.x,-w0.y)*144.5)/vec2(283.,275.);
 vec3 tx=texture2D(M,uv,-.6).rgb;
 const vec3 lu=vec3(.299,.587,.114);
 float l=clamp(dot(ramp(soft(v,W)),lu)/dot(ramp(soft(v0,w0)),lu),.5,side?1.15:1.3);l=mix(l,max(l,.70),S);tx*=pow(vec3(l),vec3(.5,1.,1.5));
 tx=mix(tx,ramp((dot(tx,lu)-.235)/.745)*vec3(1.02,.97,.84),(S>.5?.8:.6)*max(S,A)); // мелкие и повёрнутые держатся палитры золота
 col=mix(col,tx,mix(1.,see,A));gl_FragColor=vec4(min(col,1.),1.);}`));
gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);
[['p',3,0],['n',3,12],['k',1,24]].forEach(([a,s,o])=>{const l=gl.getAttribLocation(pr,a);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,28,o)});
const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
const U={};['Q','T','C','R','S','Z','A'].forEach(k=>U[k]=gl.getUniformLocation(pr,k));gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const ax=(v,a)=>{const l=Math.hypot(...v)||1,s=Math.sin(a/2)/l;return[v[0]*s,v[1]*s,v[2]*s,Math.cos(a/2)]};
const mat=([x,y,z,w])=>[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)];
const all=[];let rest=[1,0,0,0,1,0,0,0,1];
const api={
 /* n — куда смотрит лицо, turn — поворот звезды, R — радиус px, z — слой */
 add:({n,turn,R,z,small})=>{const l=Math.hypot(...n),m=n.map(q=>q/l),g={R,z,small:small?1:0,on:false,q:mul(ax([-m[1],m[0],0],Math.acos(m[2])),ax([0,0,1],turn))};if(!small)gl.uniformMatrix3fv(U.Z,false,rest=mat(g.q));all.push(g);return g},
 /* x, y — px от центра, y вниз; rot — [ось, угол] в осях экрана */
 pose:(g,x,y,s,rot)=>{g.on=s>.001;g.x=x;g.y=-y;g.s=s;let q=[0,0,0,1];for(const[a,b]of rot)q=mul(q,ax(a,b));g.m=mat(mul(q,g.q))},
 resize:(W,HH,X,Y)=>{w=W;h=HH;cx=X;cy=Y;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)},
 render:()=>{gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(U.C,cx,cy,2/w,2/h);
  for(const g of all)if(g.on){gl.uniformMatrix3fv(U.Q,false,g.m);gl.uniform4f(U.T,g.x,g.y,g.z,g.R*g.s);gl.uniform1f(U.R,g.R*g.s*ratio);gl.uniform1f(U.S,g.small);{const a=g.m,b=rest;let c=1-(a[2]*b[2]+a[5]*b[5]+a[8]*b[8]);c=Math.min(1,Math.max(0,(c-.012)/.09));gl.uniform1f(U.A,c*c*(3-2*c))} // насколько повёрнута от позы оригинала
   gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0)}}
};
if(base>65535)throw Error('много вершин');
api.resize(w,h,cx,cy);return api};
