
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import fs from 'fs';

// Manually parse .env
const envPath = path.resolve(process.cwd(), '.env');
console.log('Reading .env from:', envPath);

try {
    const envContent = fs.readFileSync(envPath, 'utf-8');
    const envConfig = {};

    envContent.split(/\r?\n/).forEach(line => {
        // Skip comments and empty lines
        if (!line || line.startsWith('#')) return;

        const match = line.match(/^\s*([^=]+)\s*=\s*(.*)$/);
        if (match) {
            const key = match[1].trim();
            let value = match[2].trim();
            // Remove quotes if any
            value = value.replace(/^['"]|['"]$/g, '');
            envConfig[key] = value;
        }
    });

    console.log('Environment variables found:', Object.keys(envConfig));

    const supabaseUrl = envConfig.VITE_SUPABASE_URL;
    const supabaseKey = envConfig.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
        console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env');
        process.exit(1);
    }

    console.log('Connecting to:', supabaseUrl);

    const supabase = createClient(supabaseUrl, supabaseKey);

    async function checkUsers() {
        console.log('--- Checking Profiles ---');
        const { data: profiles, error } = await supabase
            .from('profiles')
            .select('*');

        if (error) {
            console.error('Error fetching profiles:', error);
            console.error('Details:', error.message, error.details);
        } else {
            console.log(`Profiles found: ${profiles ? profiles.length : 0}`);
            if (profiles && profiles.length > 0) {
                console.table(profiles.map(p => ({
                    email: p.email,
                    role: p.role,
                    id: p.id
                })));
            } else {
                console.log('No profiles found in public.profiles table.');
            }
        }
    }

    checkUsers();

} catch (err) {
    console.error('Error reading .env:', err);
}
