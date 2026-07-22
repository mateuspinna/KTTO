namespace KTTO.Models;

public class Alternative
{
    public Guid Id { get; set; }

    public string Label { get; set; } = string.Empty; // A, B, C, D, E

    public string Text { get; set; } = string.Empty;

    public bool IsCorrect { get; set; }

    public string? Explanation { get; set; } // Explicação específica desta alternativa

    public int Order { get; set; }

    // Relacionamento
    public Guid QuestionId { get; set; }
    public Question Question { get; set; } = null!;
}