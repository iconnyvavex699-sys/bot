const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

const PHONE_NUMBER = '255699257505';

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        browser: ['Castor Bot', 'Chrome', '1.0']
    });

    sock.ev.on('creds.update', saveCreds);

    if (!sock.authState.creds.registered) {
        setTimeout(async () => {
            try {
                const code = await sock.requestPairingCode(PHONE_NUMBER);
                console.log('====================================');
                console.log('PAIRING CODE YAKO: ' + code);
                console.log('Ingiza hii code kwenye WhatsApp > Linked Devices > Link with phone number');
                console.log('====================================');
            } catch (e) {
                console.log('Imeshindwa kupata pairing code:', e.message);
            }
        }, 3000);
    }

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnecting:', shouldReconnect);
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('BOT IMEUNGANISHWA! Castor Bot iko online!');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
        const cmd = text.trim().toLowerCase();

        if (cmd === '.menu' || cmd === 'menu' || cmd === '.help') {
            await sock.sendMessage(from, { text: 'CASTOR BOT\n\n.menu - Onyesha menu\n.ping - Angalia kama bot iko hai\n.owner - Mmiliki wa bot\n\nBot iko online!' });
        } else if (cmd === '.ping') {
            await sock.sendMessage(from, { text: 'Pong! Bot iko hai!' });
        } else if (cmd === '.owner') {
            await sock.sendMessage(from, { text: 'Owner: Castor Kisweswe\n255699257505' });
        }
    });
}

startBot();
