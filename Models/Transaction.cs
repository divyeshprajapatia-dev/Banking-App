namespace LocalBankingApp.Models;

public class Transaction
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string Type { get; set; } = string.Empty; // "Deposit","Withdraw","Transfer Out","Transfer In","Admin Credit","Admin Debit"
    public decimal Amount { get; set; }
    public DateTime Timestamp { get; set; }
    public string Description { get; set; } = string.Empty;
    /// <summary>Short human-readable reference code, e.g. TXN-A3F2</summary>
    public string Reference { get; set; } = string.Empty;
}
