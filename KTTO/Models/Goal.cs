using System.ComponentModel.DataAnnotations;

namespace KTTO.Models;

public class Goal
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public DateOnly? Deadline { get; set; }

    // Relacionamentos
    public ICollection<Knowledge> Knowledges { get; set; } = [];
}