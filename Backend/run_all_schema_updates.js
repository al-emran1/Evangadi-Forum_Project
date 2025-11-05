// Script to apply all schema and update SQL files to your Aiven MySQL database
// Place this file in the "Backend" folder and run with `node run_all_schema_updates.js`

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const mysql = require('mysql2/promise');

// Utility to prompt user on CLI
function ask(question) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    return new Promise(resolve => rl.question(question, ans => {
        rl.close();
        resolve(ans);
    }));
}

// Try load from dbconfig.json
async function getDbConfig() {
    const configPath = path.resolve(__dirname, 'dbconfig.json');
    let config = {host: '', port: '', user: '', password: '', database: ''};
    if (fs.existsSync(configPath)) {
        try {
            const confJSON = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            for (const key of Object.keys(config)) {
                if (confJSON[key]) config[key] = confJSON[key];
            }
        } catch (e) { console.warn('Corrupted dbconfig.json, ignoring.'); }
    }
    // Prompt only if missing
    for (const key of Object.keys(config)) {
        if (!config[key]) {
            let def = (key === 'port') ? '3306' : '';
            config[key] = await ask(`${key[0].toUpperCase()+key.slice(1)}${def ? ` (${def})` : ''}: `) || def;
        }
    }
    // Save for next time
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    return config;
}

async function runSqlFile(connection, file, stageName) {
    const fpath = path.resolve(__dirname, file);
    if (!fs.existsSync(fpath)) {
        console.warn(`Cannot find SQL file: ${file}`);
        return;
    }
    let sql = fs.readFileSync(fpath, 'utf8');
    try {
        console.log(`\nRunning stage: ${stageName}\nFile: ${file}`);
        await connection.query(sql);
        console.log(`✅ Completed: ${stageName}`);
    } catch (err) {
        console.error(`❌ Error in ${stageName} (${file}):`, err.message);
        if (err.sql) console.error('Offending SQL:', err.sql);
    }
}

async function main() {
    console.log('=== Evangadi Forum: Two-Stage MySQL Schema Installer (no dependency order errors) ===\n');
    const config = await getDbConfig();
    let connection;
    try {
        connection = await mysql.createConnection({
            ...config,
            port: Number(config.port),
            multipleStatements: true
        });
        // Always run tables only first, THEN views/procs/triggers
        await runSqlFile(connection, 'schema_tables_only.sql', 'Table creation and default data');
        await runSqlFile(connection, 'schema_views_procs_triggers.sql', 'Views, procedures, triggers');
        console.log('\n✅ All schema steps complete!');
    } catch (err) {
        console.error('\n❌ Error connecting or running migration:', err.message);
    } finally {
        if (connection) await connection.end();
    }
}

main();
