using System;
using System.Configuration;
using System.Data.SqlClient;
using System.Net;
using System.Web.Mvc;

// GET /warmup. IIS calls this page after a restart, and the publication only moves the traffic when it answers 200.
// It must exercise what the first visitor would need. A page that always answers 200 approves a broken version.
[AllowAnonymous]
public class WarmupController : Controller
{
    [HttpGet, OutputCache(NoStore = true, Duration = 0)]
    public ActionResult Index()
    {
        try
        {
            using (var connection = new SqlConnection(ConfigurationManager.ConnectionStrings["Default"].ConnectionString))
            using (var command = new SqlCommand("SELECT 1", connection) { CommandTimeout = 10 })
            {
                connection.Open();
                command.ExecuteScalar();
            }
            // Load here what is slow on the first use: ORM model, menus, dictionaries, compiled views.
            return Content("ready", "text/plain");
        }
        catch (Exception error)
        {
            System.Diagnostics.Trace.TraceError("Warm-up failed: " + error);
            Response.TrySkipIisCustomErrors = true;
            Response.StatusCode = (int)HttpStatusCode.ServiceUnavailable;
            return Content("unavailable", "text/plain"); // Never return the error text: this address may be public.
        }
    }
}
