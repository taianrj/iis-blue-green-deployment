<%@ WebHandler Language="C#" Class="Warmup" %>
using System;
using System.IO;
using System.Threading;
using System.Web;

// Health page of the lab. In a real application, open the database connection and load what the first user would need.
public class Warmup : IHttpHandler
{
    private static int answers;
    public bool IsReusable { get { return true; } }

    public void ProcessRequest(HttpContext context)
    {
        string root = context.Server.MapPath("~/");
        string limit = Path.Combine(root, "breaks-after.txt");
        bool broken = File.Exists(Path.Combine(root, "broken.txt")) ||
            (File.Exists(limit) && Interlocked.Increment(ref answers) > int.Parse(File.ReadAllText(limit)));
        context.Response.Cache.SetCacheability(HttpCacheability.NoCache);
        context.Response.TrySkipIisCustomErrors = true;
        context.Response.ContentType = "text/plain";
        context.Response.StatusCode = broken ? 500 : 200;
        context.Response.Write((broken ? "broken " : "ready ") + File.ReadAllText(Path.Combine(root, "version.txt")).Trim());
    }
}
