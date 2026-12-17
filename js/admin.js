<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex,nofollow">
  <meta name="theme-color" content="#090909">

  <title>X GIRL — Owner Administration</title>

  <style>
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 20px;
      background: #090909;
      color: #fff;
      font-family: Arial, sans-serif;
    }

    .container {
      width: 100%;
      max-width: 1100px;
      margin: 40px auto;
    }

    h1 {
      color: #e50914;
      text-align: center;
      margin-bottom: 10px;
    }

    .subtitle {
      color: #aaa;
      text-align: center;
      margin-bottom: 30px;
    }

    .panel {
      background: #171717;
      border: 1px solid #333;
      border-radius: 12px;
      padding: 25px;
      margin-bottom: 20px;
    }

    label {
      display: block;
      margin: 15px 0 8px;
      color: #ddd;
    }

    input {
      width: 100%;
      padding: 14px;
      border: 1px solid #444;
      border-radius: 7px;
      background: #090909;
      color: #fff;
      font-size: 16px;
    }

    button {
      padding: 13px 18px;
      border: 0;
      border-radius: 7px;
      background: #e50914;
      color: #fff;
      font-weight: bold;
      cursor: pointer;
      margin: 8px 5px 8px 0;
    }

    button:disabled {
      opacity: .6;
      cursor: not-allowed;
    }

    .nav {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 20px;
    }

    .nav button {
      background: #292929;
    }

    #message {
      color: #ff7777;
      margin-top: 15px;
      overflow-wrap: anywhere;
    }

    #dashboard {
      display: none;
    }

    #adminContent {
      min-height: 100px;
      overflow-wrap: anywhere;
    }

    @media (max-width: 600px) {
      body {
        padding: 12px;
      }

      .container {
        margin-top: 20px;
      }

      .panel {
        padding: 18px;
      }

      button {
        width: 100%;
        margin: 5px 0;
      }
    }
  </style>
</head>

<body>
  <main class="container">

    <h1>X GIRL</h1>
    <p class="subtitle">Owner Administration Panel</p>

    <section id="loginPanel" class="panel">
      <h2>Owner Login</h2>

      <form id="ownerLoginForm" autocomplete="on">

        <label for="ownerEmail">Email address</label>

        <input
          id="ownerEmail"
          name="username"
          type="email"
          autocomplete="username"
          required
        >

        <label for="ownerPassword">Password</label>

        <input
          id="ownerPassword"
          name="password"
          type="password"
          autocomplete="current-password"
          required
        >

        <button id="loginButton" type="submit">
          LOGIN
        </button>

      </form>

      <p id="message">Loading login receiver...</p>
    </section>

    <section id="dashboard" class="panel">

      <h2>Administration Dashboard</h2>

      <nav class="nav">
        <button id="videosButton" type="button">
          Video Management
        </button>

        <button id="partnersButton" type="button">
          Partnerships
        </button>

        <button id="financeButton" type="button">
          Finance
        </button>

        <button id="siteButton" type="button">
          Site Administration
        </button>

        <button id="logoutButton" type="button">
          LOGOUT
        </button>
      </nav>

      <div id="adminContent">
        <p>Welcome. Select an administration section.</p>
      </div>

    </section>

  </main>

  <!-- LOGIN RECEIVER -->
  <script type="module" src="./js/admin-login.js"></script>

  <!-- ADMIN DASHBOARD -->
  <script type="module" src="./js/admin.js"></script>

</body>
</html>
