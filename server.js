import express from 'express';
import { createServer } from 'http';
import { Server } from "socket.io";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const server = createServer(app);
const io = new Server(server);

// Déterminer le répertoire de base (pour l'exécutable compilé ou le développement)
let __dirname;
if (process.execPath.endsWith('bun.exe') || process.execPath.endsWith('node')) {
  // Mode développement
  __dirname = fileURLToPath(new URL('.', import.meta.url));
} else {
  // Mode exécutable compilé - utiliser le dossier de l'exécutable
  __dirname = path.dirname(process.execPath);
}

const PORT = 3000;

// Servir les fichiers statiques du dossier 'public'
app.use(express.static(path.join(__dirname, 'public')));

// Servir les fichiers vidéo du dossier 'songs'
app.use('/songs', express.static(path.join(__dirname, 'songs')));

// Route pour la page admin
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Route pour la page d'affichage
app.get('/display', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'display.html'));
});

// Route API pour lister les chansons
app.get('/api/songs', (req, res) => {
    const songsDirectory = path.join(__dirname, 'songs');
    fs.readdir(songsDirectory, (err, files) => {
        if (err) {
            console.error("Impossible de lister le répertoire.", err);
            res.status(500).send("Erreur interne du serveur");
            return;
        }
        // On peut filtrer pour ne garder que certains formats si besoin
        const videoFiles = files.filter(file => ['.mp4', '.webm', '.ogg'].includes(path.extname(file).toLowerCase()));
        res.json(videoFiles);
    });
});

// Logique Socket.IO
io.on('connection', (socket) => {
    console.log('Un utilisateur est connecté');

    socket.on('disconnect', () => {
        console.log('Utilisateur déconnecté');
    });

    // Relayer les événements de contrôle de l'admin vers les écrans
    socket.on('control', (data) => {
        console.log('Événement de contrôle reçu:', data);
        // On relaie à tout le monde, y compris l'admin, pour que l'interface se mette à jour.
        io.emit('control', data);
    });

    // Relayer la progression de la vidéo du display vers l'admin
    socket.on('timeupdate', (data) => {
        socket.broadcast.emit('timeupdate', data);
    });
});

server.listen(PORT, () => {
    console.log(`Le serveur est lancé sur http://localhost:${PORT}`);
    console.log(`Page Admin: http://localhost:${PORT}/admin`);
    console.log(`Page Display: http://localhost:${PORT}/display`);
});
