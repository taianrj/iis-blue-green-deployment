<%@ Page Language="C#" %>
<%
  string version = System.IO.File.ReadAllText(Server.MapPath("~/version.txt")).Trim();
  string slot = System.IO.Path.GetFileName(Server.MapPath("~/").TrimEnd('\\'));
  Response.Cache.SetCacheability(HttpCacheability.NoCache);
%>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>A/B lab</title>
  <style>
    body { font-family: Segoe UI, sans-serif; margin: 3rem auto; max-width: 34rem; color: #1f2933; }
    .slot { display: inline-block; padding: .5rem 1.25rem; border-radius: .5rem; color: #fff; background: <%= slot == "A" ? "#1f6feb" : "#1a7f37" %>; font-size: 1.5rem; }
    dt { color: #52606d; margin-top: .75rem; } dd { margin: 0; font-weight: 600; }
  </style>
</head>
<body>
  <p class="slot">Slot <%= slot %> &middot; version <%= Server.HtmlEncode(version) %></p>
  <dl>
    <dt>Address seen by the application</dt><dd><%= Server.HtmlEncode(Request.Url.GetLeftPart(UriPartial.Authority)) %></dd>
    <dt>HTTPS</dt><dd><%= Request.IsSecureConnection %></dd>
    <dt>Client address</dt><dd><%= Server.HtmlEncode(Request.UserHostAddress) %></dd>
    <dt>Process</dt><dd><%= System.Diagnostics.Process.GetCurrentProcess().Id %></dd>
  </dl>
</body>
</html>
