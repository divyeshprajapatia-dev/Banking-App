using System.Text.Json;
using LocalBankingApp.Models;

namespace LocalBankingApp.Services;

public class Database
{
    public List<User> Users { get; set; } = new();
    public List<Transaction> Transactions { get; set; } = new();
}

public class DatabaseService
{
    private readonly string _filePath = "database.json";
    private readonly object _lock = new object();

    public DatabaseService()
    {
        EnsureDatabaseFileExists();
    }

    private void EnsureDatabaseFileExists()
    {
        if (!File.Exists(_filePath))
        {
            var db = new Database();
            // Create a default admin user
            db.Users.Add(new User
            {
                Id = 1,
                Username = "admin",
                Password = "adminpassword",
                Role = "Admin",
                Balance = 0
            });
            SaveDatabase(db);
        }
    }

    public Database GetDatabase()
    {
        lock (_lock)
        {
            var json = File.ReadAllText(_filePath);
            return JsonSerializer.Deserialize<Database>(json) ?? new Database();
        }
    }

    public void SaveDatabase(Database db)
    {
        lock (_lock)
        {
            var json = JsonSerializer.Serialize(db, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(_filePath, json);
        }
    }
}
