<?php
/*
 * Copy this file to contact-config.php and fill it in. contact-config.php is git-ignored,
 * so your real mailbox password is never committed. The live server needs contact-config.php.
 *
 * RECOMMENDED: turn on SMTP so enquiries are sent through the real mailbox.
 * 1. In cPanel > Email Accounts, make sure info@samlincsmartsolutions.co.ke exists.
 * 2. Set 'enabled' to true and type that mailbox's password below.
 * 3. Host is usually mail.<your domain>. In cPanel > Email Accounts > Connect Devices
 *    you can see the exact "Outgoing Server" and port. 465 + 'ssl' is the usual choice.
 * 4. Send a test from the website. If it fails, set 'debug' to true to see why.
 *
 * Never email this file or put it in a public place with the password filled in.
 */
return [
    'recipient' => 'info@samlincsmartsolutions.co.ke',   // where enquiries are delivered
    'debug'     => false,                           // true = show the technical reason on failure
    'smtp'      => [
        'enabled'    => false,
        'host'       => 'mail.samlincsmartsolutions.co.ke',
        'port'       => 465,
        'secure'     => 'ssl',                      // 'ssl' (port 465) or 'tls' (port 587)
        'username'   => 'info@samlincsmartsolutions.co.ke',
        'password'   => '',                         // mailbox password goes here
        'verify_ssl' => true,                       // set false only if the host's certificate does not match
    ],
];
