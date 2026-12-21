<%@ WebHandler Language="C#" Class="Slow" %>
using System;
using System.IO;
using System.Threading;
using System.Web;

// Simulates a long request, such as a report. It must finish on the slot where it started.
public class Slow : IHttpHandler
{
    public bool IsReusable { get { return true; } }

    public void ProcessRequest(HttpContext context)
    {
        string version = File.ReadAllText(context.Server.MapPath("~/version.txt")).Trim();
        int seconds;
        if (!int.TryParse(context.Request.QueryString["seconds"], out seconds)) seconds = 5;
        Thread.Sleep(TimeSpan.FromSeconds(Math.Min(60, Math.Max(0, seconds))));
        context.Response.ContentType = "text/plain";
        context.Response.Write("finished on version " + version);
    }
}
