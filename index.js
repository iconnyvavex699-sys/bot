const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');

const ADMIN = '255699257505';
const VIP = ['255699387929', '255740778976', '255655495572'];
const ALLOWED = new Set([ADMIN, ...VIP]);

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('session');
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        auth: state,
        browser: ['Bot Mpya', 'Chrome', '1.0'],
        syncFullHistory: false,
    });
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('messages.upsert', async ({ messages }) => {
        for (const msg of messages) {
            if (msg.key.remoteJid === 'status@broadcast') {
                try {
                    await sock.readMessages([msg.key]);
                    await new Promise(r => setTimeout(r, 8000));
                    const emojis = ['🩷','💛','💚','🩵','🔥','✌️'];
                    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
                    await sock.sendMessage(msg.key.remoteJid, { react: { text: emoji, key: msg.key } });
                    console.log('Status viewed + liked: ' + emoji);
                } catch (e) {}
                continue;
            }
            if (!msg.message || msg.key.fromMe) continue;
            const sender = msg.key.remoteJid.replace('@s.whatsapp.net','');
            const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').toLowerCase();
            const reply = (txt) => sock.sendMessage(msg.key.remoteJid, { text: txt });

            if (text === '.add') {
                if (ALLOWED.has(sender)) {
                    await reply('✅ Wewe ni VIP, umeshaongezwa. Karibu!');
                } else {
                    await reply('Karibu! Lipa 3000 TZS kupitia Airtel Money: 0699257505. Baada ya kulipa tuma screenshot hapa, admin atakuthibitisha.');
                }
            }
            if (text.startsWith('.approve ') && sender === ADMIN) {
                const num = text.split(' ')[1].replace(/[^0-9]/g,'');
                ALLOWED.add(num);
                await reply('✅ Namba ' + num + ' imeongezwa.');
            }
            if (text === '.menu') {
                await reply('BOT MENU\n\n.add - Kujiunga (3000)\n.menu - Menu');
            }
        }
    });

    sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
        if (qr) {
            console.log('SCAN HII QR:');
            qrcode.generate(qr, { small: true });
        }
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Imekatika, inajaribu tena...');
            if (shouldReconnect) start();
        } else if (connection === 'open') { console.log('BOT IMEWAKA!'); }
    });
}
start();