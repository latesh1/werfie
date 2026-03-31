
async function createBob() {
    const API_URL = 'http://127.0.0.1:3001/api';
    const bob = {
        handle: 'bob',
        email: 'bob@gmail.com',
        password: 'bob@1234',
        name: 'Bob'
    };

    console.log(`Attempting to create user: ${bob.handle}`);

    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bob)
        });

        if (res.ok) {
            console.log(`Successfully created user: ${bob.handle}`);
        } else {
            const error = await res.text();
            console.error(`Failed to create user ${bob.handle}:`, error);
        }
    } catch (err) {
        console.error(`Error creating user ${bob.handle}:`, err.message);
    }
}

createBob();
