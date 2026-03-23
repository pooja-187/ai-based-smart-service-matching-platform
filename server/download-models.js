const https = require('https');
const fs = require('fs');
const path = require('path');

const modelsUrl = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/';
const models = [
    'ssd_mobilenetv1_model-weights_manifest.json',
    'ssd_mobilenetv1_model-shard1',
    'ssd_mobilenetv1_model-shard2',
    'face_landmark_68_model-weights_manifest.json',
    'face_landmark_68_model-shard1',
    'face_recognition_model-weights_manifest.json',
    'face_recognition_model-shard1',
    'face_recognition_model-shard2'
];

async function downloadModel(file) {
    return new Promise((resolve, reject) => {
        const filePath = path.join(__dirname, 'models', file);
        if (fs.existsSync(filePath)) return resolve();
        console.log('Downloading', file);
        const fileStream = fs.createWriteStream(filePath);
        https.get(modelsUrl + file, (response) => {
            response.pipe(fileStream);
            fileStream.on('finish', () => {
                fileStream.close();
                console.log('Finished', file);
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(filePath, () => { });
            reject(err);
        });
    });
}

async function main() {
    for (const model of models) {
        await downloadModel(model);
    }
    console.log('All models downloaded');
}

main();
