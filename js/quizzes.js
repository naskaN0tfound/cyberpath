/* Weekly quizzes: week -> [question, [options], correctIndex, explanation]. Options are shuffled at run time. */
window.QUIZZES = {
  1: [
    ["What does DHCP do?", ["Translates names into IP addresses", "Automatically gives devices an IP address and network settings", "Encrypts web traffic", "Blocks unwanted traffic"], 1, "DHCP hands out an IP address, gateway and DNS server automatically. DNS is the service that translates names."],
    ["Which port does HTTPS use by default?", ["80", "22", "443", "53"], 2, "HTTPS uses 443. HTTP is 80, SSH is 22 and DNS is 53."],
    ["Which protocol is connection-oriented and starts with a three-way handshake?", ["UDP", "TCP", "ICMP", "ARP"], 1, "TCP does SYN, SYN-ACK, ACK before sending data. UDP just sends."],
    ["Which of these is a private IPv4 address?", ["8.8.8.8", "172.32.1.1", "192.168.4.20", "203.0.113.5"], 2, "192.168.0.0/16 is private. The private 172 range ends at 172.31.255.255, so 172.32.1.1 is public."],
    ["A switch mainly forwards frames using which kind of address?", ["MAC addresses", "Domain names", "Port numbers", "Passwords"], 0, "Switches work on MAC addresses inside a LAN. Routers use IP addresses between networks."]
  ],
  2: [
    ["Which command prints your current directory?", ["ls", "pwd", "cd", "whoami"], 1, "pwd means print working directory."],
    ["What does chmod 600 key.pem do?", ["Gives the owner read and write and nobody else any access", "Lets everyone read and write", "Makes the file executable", "Deletes the file"], 0, "6 = read+write for the owner, 0 = nothing for group and others."],
    ["Which command lists hidden files too?", ["ls -a", "ls -h", "ls -x", "ls --hide"], 0, "-a shows all entries, including those starting with a dot."],
    ["In the permissions -rwxr-xr--, what can others do?", ["Read only", "Read and execute", "Nothing", "Read, write and execute"], 0, "The last triple is r-- so others can only read."],
    ["Which command shows the user you are logged in as?", ["whoami", "uname", "pwd", "man"], 0, "whoami prints your username."]
  ],
  3: [
    ["Which line correctly loops five times (0 to 4)?", ["for i in range(5):", "loop i to 5:", "for (i = 0; i < 5)", "repeat 5:"], 0, "range(5) gives 0, 1, 2, 3, 4."],
    ["What data type is 3.14 in Python?", ["int", "str", "float", "bool"], 2, "Numbers with a decimal point are floats."],
    ["What does len(\"hello\") return?", ["4", "5", "6", "It is an error"], 1, "The string has 5 characters."],
    ["Which keyword defines a function in Python?", ["func", "def", "fn", "define"], 1, "Functions start with def."],
    ["What prints? if 5 > 3 and 2 > 4: print(\"A\") else: print(\"B\")", ["A", "B", "Both", "An error"], 1, "and needs both sides true. 2 > 4 is false, so the else branch prints B."]
  ],
  4: [
    ["Which of these cannot be reversed to get the original data back?", ["Encryption", "Hashing", "Encoding", "Base64"], 1, "A good hash is one-way. Encryption is reversible with the key and encoding is reversible by anyone."],
    ["What does two-factor authentication (2FA) add?", ["A second proof of identity", "A faster login", "A longer password", "Antivirus protection"], 0, "It combines something you know with something you have or are."],
    ["What is phishing?", ["Tricking people into giving up data with fake messages", "Guessing passwords with software", "Flooding a server with traffic", "Encrypting files for ransom"], 0, "Phishing is a form of social engineering, usually via email, text or fake sites."],
    ["What does the CIA triad stand for?", ["Confidentiality, Integrity, Availability", "Control, Identify, Authorise", "Cipher, Identity, Access", "Core, Internet, Applications"], 0, "The three goals of information security."],
    ["Why add a salt before hashing a password?", ["So identical passwords get different hashes", "To make hashes shorter", "So the hash can be decrypted", "To speed up logins"], 0, "Salts defeat precomputed tables and stop one guess from cracking many accounts at once."]
  ],
  5: [
    ["What does HTTP status 404 mean?", ["The server crashed", "The page or resource was not found", "Login is required", "The request succeeded"], 1, "404 Not Found. Success is 200 and server errors are 5xx."],
    ["What does HTTPS add compared with HTTP?", ["Encryption using TLS", "Faster pages", "Bigger pages", "Free hosting"], 0, "TLS encrypts traffic between browser and server."],
    ["Where is a session cookie stored?", ["In the user's browser", "On the router", "In DNS", "On the keyboard"], 0, "The browser keeps the cookie and sends it back with every request. The server uses its ID to find your session."],
    ["Which language runs in the browser to make pages interactive?", ["JavaScript", "SQL", "Bash", "COBOL"], 0, "JavaScript runs client-side in every browser."],
    ["Which HTTP method is normally used to submit a login form?", ["GET", "POST", "HEAD", "OPTIONS"], 1, "POST sends data in the body. GET would put the password in the URL."]
  ],
  6: [
    ["What is the best defence against SQL injection?", ["Parameterised queries", "Hiding the login page", "Longer passwords", "Using HTTPS only"], 0, "Parameterised queries keep data separate from SQL code."],
    ["Cross-site scripting (XSS) lets an attacker do what?", ["Run script in other users' browsers", "Read the server's disk directly", "Crack Wi-Fi passwords", "Flood bandwidth"], 0, "Injected script runs with the victim's access to that site."],
    ["Which of these is an OWASP Top 10 category?", ["Broken Access Control", "Slow Page Loads", "Bad Colour Contrast", "Large Images"], 0, "Broken Access Control is a long-standing top entry."],
    ["Where must input validation always happen?", ["On the server", "Only in the browser", "Only in CSS", "Nowhere, browsers do it"], 0, "Client-side checks are for convenience. Attackers can skip the browser entirely."],
    ["Where is it appropriate to practise web attacks?", ["PortSwigger labs and apps on your own PC", "Any site that looks weak", "Your school's website", "A competitor's shop"], 0, "Only authorised labs and systems you own."]
  ],
  7: [
    ["What must you have before testing a system?", ["Written permission and a defined scope", "A fast computer", "A guess at the admin password", "Nothing if it is quick"], 0, "Permission and scope make testing legal and safe."],
    ["What does \"scope\" mean in a penetration test?", ["Which systems and actions are allowed", "The length of the report", "The tool being used", "The price"], 0, "Anything outside the scope is off limits."],
    ["CVSS scores run from...", ["0 to 10", "1 to 5", "0 to 100", "A to F"], 0, "9.0 to 10.0 is Critical."],
    ["What is responsible disclosure?", ["Privately reporting a flaw and giving time to fix it", "Posting it publicly at once", "Selling it to the highest bidder", "Using it quietly"], 0, "Give the owner a fair chance to fix before details go public."],
    ["A useful report finding includes...", ["Description, impact, evidence and a fix", "Only a screenshot", "Only raw tool output", "Just a colour"], 0, "A reader should understand what, why it matters, proof, and how to fix it."]
  ],
  8: [
    ["What does a firewall do?", ["Allows or blocks traffic based on rules", "Speeds up your internet", "Stores your passwords", "Encrypts your disk"], 0, "Rules decide which connections are allowed."],
    ["What is Wireshark used for?", ["Capturing and analysing network packets", "Writing documents", "Editing photos", "Compressing files"], 0, "It is a protocol analyser."],
    ["Which Wireshark display filter shows only DNS traffic?", ["dns", "only dns", "show:dns", "protocol=dns"], 0, "Typing the protocol name filters by it."],
    ["Which protocol sends data in clear text and should be avoided?", ["Telnet", "SSH", "HTTPS", "SFTP"], 0, "Telnet exposes passwords. SSH is the encrypted replacement."],
    ["What does an IDS (intrusion detection system) do?", ["Detects suspicious activity and raises alerts", "Assigns IP addresses", "Resolves domain names", "Backs up files"], 0, "It watches traffic or logs for signs of attack."]
  ],
  9: [
    ["Where do you review logon failures on Windows?", ["Event Viewer", "Notepad", "Paint", "Clock"], 0, "Event Viewer, under Windows Logs and Security."],
    ["What can Windows Defender Firewall do?", ["Block inbound and outbound connections by rule", "Edit the registry", "Install drivers", "Compress files"], 0, "It filters traffic by program, port and direction."],
    ["What does the principle of least privilege say?", ["Give users only the access they need", "Everyone should be admin", "Remove all passwords", "Disable updates"], 0, "Less access means less damage when something goes wrong."],
    ["Which Windows Security event ID means a failed logon?", ["4625", "4624", "1000", "7"], 0, "4625 is a failed logon and 4624 is a successful one."],
    ["Which account should you use for daily work?", ["A standard user account", "Administrator all the time", "Guest only", "The SYSTEM account"], 0, "Keep admin rights for when they are really needed."]
  ],
  10: [
    ["What is a \"flag\" in a CTF?", ["A secret string that proves you solved the challenge", "A virus", "A firewall rule", "A scoreboard"], 0, "You submit it to earn points."],
    ["Base64 is...", ["An encoding, not encryption", "Strong encryption", "A hash", "A firewall"], 0, "It only changes representation. Anyone can decode it."],
    ["Which Linux command searches for text inside files?", ["grep", "chmod", "pwd", "ping"], 0, "grep -r searches whole folders."],
    ["Applying ROT13 twice gives you...", ["The original text", "Gibberish", "A hash", "Base64"], 0, "13 + 13 = 26 letters, a full lap of the alphabet."],
    ["Where can beginners legally practise CTFs?", ["picoCTF", "Random company websites", "A neighbour's Wi-Fi", "Public kiosks"], 0, "picoCTF, TryHackMe and similar platforms are built for it."]
  ],
  11: [
    ["What is the first step of a permitted engagement?", ["Confirm scope and rules in writing", "Run every tool you know", "Delete the logs", "Post findings online"], 0, "Agree what is allowed before touching anything."],
    ["Which target is acceptable for your mini project?", ["A training app running on your own PC, like OWASP Juice Shop", "A random website", "Your school network", "A bank"], 0, "Only systems you own or have permission to test."],
    ["After finding a vulnerability, what should you do?", ["Validate it safely, rate it and recommend a fix", "Exploit it further for fun", "Hide it", "Show it to friends"], 0, "Stay inside the scope and focus on helping the owner."],
    ["A good recommendation is...", ["Specific and actionable", "Vague", "Full of blame", "Only jargon"], 0, "The reader should know exactly what to change."],
    ["Risk is usually judged by...", ["Likelihood and impact", "Colour of the report", "Brand of the tool", "Length of the report"], 0, "How likely is it and how bad would it be?"]
  ],
  12: [
    ["A good portfolio project shows...", ["Your process, code and what you learned", "Real client secrets", "Someone else's work", "Hidden methods"], 0, "Reviewers want to see how you think."],
    ["What should never appear in a public portfolio?", ["Real passwords, keys or private data", "Screenshots of your own lab", "A README", "A diagram of a made-up lab"], 0, "Scrub secrets and private data before publishing."],
    ["Which free service can host your code and README?", ["GitHub", "Photoshop", "Excel", "Notepad"], 0, "GitHub (and GitHub Pages) is free for public projects."],
    ["A README should explain...", ["What it is, how to run it and what you learned", "Only your name", "Your passwords", "Nothing"], 0, "It is the front door of the project."],
    ["Certificates and badges from training sites show...", ["Evidence of completed training", "A guaranteed job", "Admin rights", "Nothing at all"], 0, "They support your portfolio but your projects matter more."]
  ]
};
