// BLACK-MD plugin: BlizzFlix HD – install the movie app straight from WhatsApp
// Commands: .blizzflix  (aliases: .blizzflixhd .flix .getflix .movieapp)
//   .blizzflix          -> app card + the APK file
//   .blizzflix link     -> card with download links only (no file)
//   .blizzflix steps    -> install guide
//   .blizzflix old      -> previous package (v1.0.90)
//   .blizzflix support  -> help / community group
//   .blizzflix version  -> check the latest version on the site

const SITE = 'https://app.blizzvault.space';
const APK = `${SITE}/downloads/BlizzFlix-HD.apk`;
const APK_OLD = `${SITE}/downloads/BlizzFlix.apk`;
const LOGO = `${SITE}/assets/blizzflix-logo.webp`;
const GROUP = 'https://chat.whatsapp.com/GemClqjAUGM48IdZG7P07S?s=cl&p=a&iam=2';
const EMAIL = 'botfleettechnologies@gmail.com';
const FALLBACK_VERSION = '1.0.105';
const FALLBACK_SIZE = '9.0 MB';

const MIME_APK = 'application/vnd.android.package-archive';

function toBold(str) {
  return String(str).split('').map(c => {
    const k = c.charCodeAt(0);
    if (k >= 65 && k <= 90) return String.fromCodePoint(0x1D5D4 + k - 65);
    if (k >= 97 && k <= 122) return String.fromCodePoint(0x1D5EE + k - 97);
    if (k >= 48 && k <= 57) return String.fromCodePoint(0x1D7EC + k - 48);
    return c;
  }).join('');
}

const BAR = '╰───────────────────•─•';

function getFetch() {
  if (typeof fetch === 'function') return fetch;
  try { return require('node-fetch'); } catch (_) { return null; }
}

// Read the live version/size from the download page (falls back to known values)
async function liveInfo() {
  const info = { version: FALLBACK_VERSION, size: FALLBACK_SIZE, live: false };
  const f = getFetch();
  if (!f) return info;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 6000) : null;
  try {
    const res = await f(SITE + '/', { signal: ctrl ? ctrl.signal : undefined, headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) return info;
    const html = await res.text();
    const v = html.match(/v(\d+\.\d+\.\d+)/i);
    const s = html.match(/(\d+(?:\.\d+)?)\s*MB/i);
    if (v) { info.version = v[1]; info.live = true; }
    if (s) info.size = `${s[1]} MB`;
  } catch (_) { /* offline – use fallback */ } finally { if (timer) clearTimeout(timer); }
  return info;
}

function cardText(info, withLinks) {
  let t = `╭──〖 🎬 ${toBold('BLIZZFLIX HD')} 〗\n`;
  t += `│❒•• ${toBold('Movies, series & live entertainment')}\n`;
  t += `│❒•• ${toBold('Make tonight a BlizzFlix night')}\n${BAR}\n\n`;
  t += `╭──〖 📱 ${toBold('APP INFO')} 〗\n`;
  t += `│❒•• ${toBold('Platform')}  ⟫  Android (APK)\n`;
  t += `│❒•• ${toBold('Version')}  ⟫  v${info.version}\n`;
  t += `│❒•• ${toBold('Size')}  ⟫  ${info.size}\n`;
  t += `│❒•• ${toBold('Themes')}  ⟫  5 colour themes\n`;
  t += `│❒•• ${toBold('Player')}  ⟫  Choose orientation\n${BAR}\n\n`;
  t += `╭──〖 ✨ ${toBold('FEATURES')} 〗\n`;
  t += `│❒•• 🎞 ${toBold('Movies')}\n`;
  t += `│❒•• 📺 ${toBold('Series')}\n`;
  t += `│❒•• 📡 ${toBold('Live entertainment')}\n`;
  t += `│❒•• 🏠 ${toBold('Everything on one home screen')}\n${BAR}\n`;
  if (withLinks) {
    t += `\n╭──〖 📥 ${toBold('DOWNLOAD')} 〗\n`;
    t += `│❒•• ${APK}\n`;
    t += `│❒•• ${toBold('Website')}  ⟫  ${SITE}\n${BAR}\n`;
  }
  return t;
}

function stepsText(prefix) {
  let t = `╭──〖 🛠 ${toBold('HOW TO INSTALL')} 〗\n`;
  t += `│❒•• 1️⃣ ${toBold('Send')} ${prefix}blizzflix ${toBold('and wait for the APK file')}\n`;
  t += `│❒•• 2️⃣ ${toBold('Tap the file to open it')}\n`;
  t += `│❒•• 3️⃣ ${toBold('Approve “install from this source” if Android asks')}\n`;
  t += `│❒•• 4️⃣ ${toBold('Tap Install, then Open')}\n${BAR}\n\n`;
  t += `⚠️ ${toBold('Only allow installs from WhatsApp / your Files app, and switch it off again after installing.')}\n\n`;
  t += `${toBold('Can’t open the file?')} ${toBold('Use')} ${prefix}blizzflix link ${toBold('and download from the website in your browser.')}`;
  return t;
}

function supportText() {
  let t = `╭──〖 💬 ${toBold('BLIZZFLIX SUPPORT')} 〗\n`;
  t += `│❒•• ${toBold('Community')}  ⟫  ${GROUP}\n`;
  t += `│❒•• ${toBold('Email')}  ⟫  ${EMAIL}\n`;
  t += `│❒•• ${toBold('Website')}  ⟫  ${SITE}\n${BAR}\n\n`;
  t += `${toBold('Made by BotFleet Technologies Kenya')} 🇰🇪`;
  return t;
}

function linkCard(title, body) {
  return {
    externalAdReply: {
      showAdAttribution: false,
      title,
      body,
      thumbnailUrl: LOGO,
      sourceUrl: SITE,
      mediaType: 1,
      renderLargerThumbnail: true
    }
  };
}

async function sendApk(client, m, url, fileName, caption) {
  try {
    await client.sendMessage(m.chat, {
      document: { url },
      mimetype: MIME_APK,
      fileName,
      caption
    }, { quoted: m });
    return true;
  } catch (e) {
    console.error('[blizzflix] APK send failed:', e && e.message);
    return false;
  }
}

module.exports = [
  {
    command: ['blizzflix', 'blizzflixhd', 'flix', 'getflix', 'movieapp'],
    description: 'Install BlizzFlix HD (movies, series & live TV app) from WhatsApp',
    category: 'movie',
    handler: async (client, m, ctx) => {
      const { reply, prefix = '.' } = ctx;
      const arg = String((ctx.args && ctx.args[0]) || ctx.text || '').trim().toLowerCase();
      const say = reply || (t => client.sendMessage(m.chat, { text: t }, { quoted: m }));

      try {
        if (['steps', 'install', 'guide', 'how'].includes(arg)) return say(stepsText(prefix));
        if (['support', 'help', 'contact', 'group'].includes(arg)) return say(supportText());

        if (['old', 'old-version', 'v1', 'previous'].includes(arg)) {
          await say(`⏳ ${toBold('Sending previous BlizzFlix package (v1.0.90)...')}`);
          const ok = await sendApk(client, m, APK_OLD, 'BlizzFlix.apk', `🎬 ${toBold('BlizzFlix')} v1.0.90`);
          if (!ok) await say(`⚠️ ${toBold('Could not send the file. Download here:')}\n${APK_OLD}`);
          return;
        }

        if (['version', 'check', 'update', 'latest'].includes(arg)) {
          const info = await liveInfo();
          return say(
            `🎬 ${toBold('BlizzFlix HD')}\n` +
            `${toBold('Latest version')}  ⟫  v${info.version}${info.live ? '' : ' (offline check)'}\n` +
            `${toBold('Size')}  ⟫  ${info.size}\n\n${toBold('Get it')}  ⟫  ${prefix}blizzflix`
          );
        }

        const info = await liveInfo();
        const linksOnly = ['link', 'links', 'url', 'web', 'site'].includes(arg);

        await client.sendMessage(m.chat, {
          text: cardText(info, linksOnly),
          contextInfo: linkCard(`BlizzFlix HD v${info.version}`, 'Movies • Series • Live entertainment')
        }, { quoted: m });

        if (linksOnly) return;

        await say(`⏳ ${toBold('Sending the APK (')}${info.size}${toBold(')... please wait')}`);
        const ok = await sendApk(
          client, m, APK, `BlizzFlix-HD-v${info.version}.apk`,
          `🎬 ${toBold('BlizzFlix HD')} v${info.version}\n\n${toBold('Open the file and tap Install.')}\n${toBold('Need help?')} ${prefix}blizzflix steps`
        );
        if (!ok) {
          await say(
            `⚠️ ${toBold('Could not send the file here. Download it directly:')}\n${APK}\n\n` +
            `${toBold('Install guide')}  ⟫  ${prefix}blizzflix steps`
          );
        }
      } catch (err) {
        console.error('[blizzflix] error:', err);
        await say(`❌ ${toBold('Something went wrong. Download here:')}\n${APK}`).catch(() => {});
      }
    }
  }
];
