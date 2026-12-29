// Genera un PNG 512x512 (casa pixel + sol) sin dependencias, para `tauri icon`.
import { mkdir, writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";
const S=512, px=new Uint8Array(S*S*4);
function rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){if(i<0||j<0||i>=S||j>=S)continue;const o=(j*S+i)*4;px[o]=c[0];px[o+1]=c[1];px[o+2]=c[2];px[o+3]=255;}}
rect(0,0,S,S,[10,20,38]);                 // cielo noche
rect(356,56,72,72,[255,225,160]);         // sol/luna crema
rect(116,196,280,220,[232,213,183]);      // casa beige
rect(96,172,320,36,[90,64,48]);           // techo
rect(216,256,84,84,[255,200,110]);        // ventana iluminada
for(let i=0;i<4;i++){rect(216+i*21,256,6,84,[40,32,28]);rect(216,256+i*21,84,6,[40,32,28]);}
rect(56,300,96,116,[38,92,58]);           // bugambilia
for(let k=0;k<70;k++)rect(60+((k*37)%88),306+((k*53)%104),10,10,[214,64,140]);
rect(0,416,S,96,[24,28,36]);              // calle
rect(150,392,150,44,[240,240,240]);       // March blanco
rect(182,362,84,36,[240,240,240]);
rect(192,368,28,24,[30,44,66]);rect(228,368,28,24,[30,44,66]);
rect(168,428,30,30,[18,18,22]);rect(256,428,30,30,[18,18,22]);
rect(392,340,14,76,[20,20,24]);           // portón
for(let i=0;i<3;i++)rect(372+i*44,352,30,26,[240,190,60]); // macetas amarillas
const crcTable=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcTable[n]=c>>>0;}
function crc(buf){let c=0xffffffff;for(const b of buf)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function chunk(type,data){const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const body=Buffer.concat([Buffer.from(type),data]);const crcb=Buffer.alloc(4);crcb.writeUInt32BE(crc(body));return Buffer.concat([len,body,crcb]);}
const raw=Buffer.alloc(S*(S*4+1));
for(let y=0;y<S;y++){raw[y*(S*4+1)]=0;Buffer.from(px.buffer,y*S*4,S*4).copy(raw,y*(S*4+1)+1);}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(S,0);ihdr.writeUInt32BE(S,4);ihdr[8]=8;ihdr[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]);
await mkdir("src-tauri/icons",{recursive:true});
await writeFile("src-tauri/icons/icon.png",png);
console.log("icono generado: src-tauri/icons/icon.png");
