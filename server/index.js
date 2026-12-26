import app from './app.js';
import express from 'express';
import path from 'node:path';

app.use(express.static('dist'));
app.get(['/admin', '/admin.html'], (req, res) => res.sendFile(path.resolve('dist/index.html')));
const port = Number(process.env.PORT || 3001);
app.listen(port, process.env.HOST || '127.0.0.1', () => console.log('Aracribs listening on port', port));
