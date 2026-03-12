namespace LocalBankingApp.Models;

public class Transaction
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Type { get; set; } = string.Empty; // "Deposit", "Withdraw", "Transfer"
    public decimal Amount { get; set; }
    public DateTime Timestamp { get; set; }
    public string Description { get; set; } = string.Empty;
}
