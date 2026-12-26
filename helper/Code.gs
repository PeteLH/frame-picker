/**
 * Frame Picker Helper
 * Google Photos won't accept uploads straight from a web page, so the app sends this
 * a temporary Dropbox link and this passes the photo on. It stores and logs nothing.
 * It can only act with the Google sign-in that the app sends along with each request.
 */
function doPost(e) {
  try {
    const ask = JSON.parse(e.postData.contents);
    if (!/^https:\/\/[a-z0-9]+\.dl\.dropboxusercontent\.com\//.test(ask.link || '')) return reply({error: 'Only Dropbox links are accepted', status: 400});
    if (!ask.token || !/^image\/[a-z]+$/.test(ask.type || '')) return reply({error: 'Bad request', status: 400});
    const photo = UrlFetchApp.fetch(ask.link, {muteHttpExceptions: true, followRedirects: false});
    if (photo.getResponseCode() !== 200) return reply({error: 'Dropbox link did not work', status: 502});
    const up = UrlFetchApp.fetch('https://photoslibrary.googleapis.com/v1/uploads', {
      method: 'post', contentType: 'application/octet-stream', payload: photo.getContent(), muteHttpExceptions: true,
      headers: {Authorization: 'Bearer ' + ask.token, 'X-Goog-Upload-Content-Type': ask.type, 'X-Goog-Upload-Protocol': 'raw'}
    });
    const text = up.getContentText();
    return reply(up.getResponseCode() === 200 ? {upload: text} : {error: text.slice(0, 200), status: up.getResponseCode()});
  } catch (err) {
    return reply({error: String(err).slice(0, 200), status: 500});
  }
}
function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
