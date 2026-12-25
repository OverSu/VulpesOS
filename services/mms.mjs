// SPDX-License-Identifier: MPL-2.0
// JSON transport for Gaia attachments; blobs are encoded at the app boundary.
export const MMS_MAX_BYTES = 600 * 1024;
export function mmsPayload(message) {
  if (!message || !Array.isArray(message.receivers) || !message.receivers.length || message.receivers.length>10 ||
      message.receivers.some(n=>typeof n!=='string')) throw Error('INVALID_NUMBER');
  const recipients = message.receivers.map(number => number.replace(/[ \u00a0\u202f().-]/g, ''));
  if (recipients.some(number => !/^\+?[0-9]{3,20}$/.test(number))) throw Error('INVALID_NUMBER');
  const parts=[];
  if(message.smil) parts.push({id:'smil.xml',type:'application/smil',data:utf8Base64(message.smil)});
  for(const [i,a] of (message.attachments || []).entries()) {
    const content=a.content;
    if(!content?.__vulpesBlobV1 || typeof content.base64!=='string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(content.base64)) throw Error('INVALID_MMS');
    parts.push({id:a.location || a.id?.replace(/[<>]/g,'') || 'attachment-'+i,type:mimeType(content.type),data:content.base64});
  }
  if(!parts.length || parts.length>20 || parts.reduce((n,p)=>n+Math.floor(p.data.length*3/4) - (p.data.endsWith('==') ? 2 : p.data.endsWith('=') ? 1 : 0),0)>MMS_MAX_BYTES) throw Error('MMS_TOO_LARGE');
  return {recipients,subject:message.subject || '',parts};
}
function utf8Base64(text) {const bytes=new TextEncoder().encode(text);let s='';for(const byte of bytes)s+=String.fromCharCode(byte);return btoa(s);}
function mimeType(type) {
  return String(type || '').split(';', 1)[0].trim().toLowerCase();
}
function isPresentation(type) {
  return ['application/smil', 'application/smil+xml'].includes(mimeType(type));
}
function decodeText(data) {
  return new TextDecoder().decode(Uint8Array.from(atob(data), c => c.charCodeAt(0)));
}

// Older inboxes stored parameterized SMIL parts as downloadable files.
export function restoreMmsPresentation(message) {
  const part = message.attachments?.find(a => isPresentation(a.content?.type) && a.content?.__vulpesBlobV1);
  if (!part) return false;
  message.smil ||= decodeText(part.content.base64);
  message.attachments = message.attachments.filter(a => a !== part);
  return true;
}

export function receivedMms(row) {
  let smil='',body='';const attachments=[];
  for(const part of row.parts || []) {
    const type=mimeType(part.type);
    if(isPresentation(type) || type === 'text/plain') {
      const text=decodeText(part.data);
      if(isPresentation(type)) {smil=text;continue;}
      body+=text;
    }
    attachments.push({id:part.id,location:part.id,content:{__vulpesBlobV1:true,type,base64:part.data}});
  }
  return {...row,body,smil,attachments,timestamp:row.timestamp || Date.now()};
}
