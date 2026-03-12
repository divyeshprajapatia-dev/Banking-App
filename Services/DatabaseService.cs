using System.Text.Json;
using LocalBankingApp.Models;

namespace LocalBankingApp.Services;

public class Database
{
    public List<User>        Users        { get; set; } = new();
    public List<Transaction> Transactions { get; set; } = new();
}

public class DatabaseService
{
    private readonly string _filePath = "database.json";
    private readonly object _lock     = new object();

    public DatabaseService()
    {
        EnsureDatabaseFileExists();
    }

    private void EnsureDatabaseFileExists()
    {
        if (!File.Exists(_filePath))
        {
            var db = new Database();
            db.Users.Add(new User
            {
                Id            = 1,
                Username      = "admin",
                Password      = "adminpassword",
                Role          = "Admin",
                Balance       = 0,
                AccountNumber = GenerateAccountNumber(1),
                CreatedAt     = DateTime.UtcNow
            });
            SaveDatabase(db);
        }
        else
        {
            // Back-fill AccountNumber and CreatedAt for any existing users
            var db = GetDatabase();
            bool changed = false;
            foreach (var user in db.Users)
            {
                if (string.IsNullOrEmpty(user.AccountNumber))
                {
                    user.AccountNumber = GenerateAccountNumber(user.Id);
                    changed = true;
                }
                if (user.CreatedAt == default)
                {
                    user.CreatedAt = DateTime.UtcNow;
                    changed = true;
                }
            }
            if (changed) SaveDatabase(db);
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
            var opts = new JsonSerializerOptions { WriteIndented = true };
            File.WriteAllText(_filePath, JsonSerializer.Serialize(db, opts));
        }
    }

    /// <summary>
    /// Generates a stable 10-digit account number from a user's Id.
    /// Format: 40-{Id padded to 8 digits}
    /// </summary>
    public static string GenerateAccountNumber(int id) =>
        $"40{id:D8}";
}
