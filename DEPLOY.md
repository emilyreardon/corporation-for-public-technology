# Putting Live text online at interfaces.emilyreardon.org

In the steps below, `SERVER-IP` means your server's address from Hetzner (four numbers with dots, like `95.217.12.34`).

## Part A: before 1pm (about 20 minutes)

### A1. Make a key for logging in to the server (on your Mac)
A key is safer than a password: the server only accepts your Mac.

In Terminal:

    ls ~/.ssh/id_ed25519.pub

- If it prints a path, you already have a key: skip to the copy command below.
- If it says "No such file", make one: `ssh-keygen -t ed25519`, then press Return at each question (or type a passphrase if you'd like one).

Copy the key to the clipboard:

    pbcopy < ~/.ssh/id_ed25519.pub

This is the *public* half, meant to be shared. The private half never leaves your Mac.

### A2. Create a Hetzner account
Sign up for **Hetzner Cloud**. New accounts sometimes need an identity check before ordering; if so, follow their instructions.

### A3. Create the server (Hetzner Cloud Console)
Create a project (for example "interfaces"), then **Add Server**:
- **Location:** Nuremberg, Falkenstein or Helsinki
- **Image:** Ubuntu 24.04
- **Type:** shared vCPU, the smallest one available (about $8/month)
- **Networking:** keep **Public IPv4** on (most phones need it)
- **SSH keys:** Add SSH key → paste (Cmd+V) → give it a name like "my mac"
- **Name:** interfaces

Create it. Copy its **IPv4 address**: that's `SERVER-IP`.

### A4. Point the address at the server (GoDaddy)
My Products → emilyreardon.org → **DNS** → **Add New Record**:
- **Type:** A
- **Name:** interfaces
- **Value:** `SERVER-IP`
- **TTL:** the shortest offered (for example 600 seconds)

Save. Don't change any other records: they keep your main site working.
The new address can take from a few minutes to an hour to start working; your 1–2pm meeting covers that.

## Part B: after 2pm (about 15 minutes)

### B1. Upload the folder (on your Mac)
Stop the server running on your Mac first (Ctrl+C in its Terminal window), so `data.db` is fully saved. Then:

    scp -r ~/Desktop/live-text root@SERVER-IP:/opt/

The first time, it asks whether to trust the server: type `yes`. This copies everything, including `data.db` with all the responses so far.

### B2. Run the setup (one command)

    ssh -t root@SERVER-IP bash /opt/live-text/setup-server.sh interfaces.emilyreardon.org

It takes 2–3 minutes. Near the end it asks for the **admin password** (for taking responses down at /admin): choose a new one, letters and hyphens.
It finishes with "Done. Live text is running."

### B3. Check it
- Open `https://interfaces.emilyreardon.org` and press `f`.
- With your phone **on cellular** (Wi-Fi off), scan the QR code and send a response.
- Open `https://interfaces.emilyreardon.org/admin` and log in.

## After it's live: making changes

From now on, **the server's `data.db` is the real one.** Never upload the whole folder again, or your Mac's older copy would replace it. Upload only the file you changed:

- The question or bank (no restart needed; reload the display afterwards):

      scp ~/Desktop/live-text/public/prompt.js root@SERVER-IP:/opt/live-text/public/

- `server.js` or `hold-words.txt` (then restart the program):

      scp ~/Desktop/live-text/server.js root@SERVER-IP:/opt/live-text/
      ssh root@SERVER-IP systemctl restart live-text

- If something seems wrong, see the program's recent messages:

      ssh root@SERVER-IP journalctl -u live-text -n 30 --no-pager

- To change the admin password:

      ssh -t root@SERVER-IP CHANGE_PASSWORD=yes bash /opt/live-text/setup-server.sh interfaces.emilyreardon.org
