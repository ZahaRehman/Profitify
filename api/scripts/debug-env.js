import dotenv from 'dotenv';
dotenv.config();

const dbUrl = process.env.DATABASE_URL;
if (dbUrl) {
    const parts = dbUrl.split('@');
    if (parts.length > 1) {
        const creds = parts[0].split(':');
        const masked = creds[0] + ':****@' + parts[1];
        console.log(`DATABASE_URL as seen by Node: [${masked}]`);
        console.log(`URL length: ${dbUrl.length}`);
        console.log(`Ends with newline? ${dbUrl.endsWith('\n')}`);
        console.log(`Ends with carriage return? ${dbUrl.endsWith('\r')}`);
        console.log(`Ends with space? ${dbUrl.endsWith(' ')}`);
    } else {
        console.log('DATABASE_URL format unexpected');
    }
} else {
    console.log('DATABASE_URL is undefined');
}
