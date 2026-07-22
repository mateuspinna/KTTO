using KTTO.Infrastructure;
using KTTO.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KTTO.Controllers;

[ApiController]
[Route("api/goals/{goalId}/knowledges/{knowledgeId}/contents/{contentId}/questions")]
public class QuestionController : ControllerBase
{
    private readonly KttoDbContext _context;

    public QuestionController(KttoDbContext context)
    {
        _context = context;
    }

    // GET
    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetQuestions(
        Guid goalId, Guid knowledgeId, Guid contentId,
        [FromQuery] string? discipline,
        [FromQuery] string? topic,
        [FromQuery] DifficultyLevel? difficulty)
    {
        var content = await _context.KnowledgeContents
            .FirstOrDefaultAsync(c => c.KnowledgeId == knowledgeId && c.Id == contentId);

        if (content == null) return NotFound("Content not found");

        var query = _context.Questions
            .Include(q => q.Alternatives.OrderBy(a => a.Order))
            .Where(q => q.KnowledgeContentId == contentId);

        if (!string.IsNullOrWhiteSpace(discipline))
            query = query.Where(q => q.Discipline == discipline);
        if (!string.IsNullOrWhiteSpace(topic))
            query = query.Where(q => q.Topic == topic);
        if (difficulty.HasValue)
            query = query.Where(q => q.Difficulty == difficulty);

        var questions = await query
            .OrderByDescending(q => q.CreatedAt)
            .Select(q => new
            {
                q.Id,
                q.Statement,
                q.Explanation,
                q.Discipline,
                q.Topic,
                q.Difficulty,
                q.CreatedAt,
                Alternatives = q.Alternatives.OrderBy(a => a.Order).Select(a => new
                {
                    a.Id,
                    a.Label,
                    a.Text,
                    a.IsCorrect,
                    a.Explanation,
                    a.Order
                })
            })
            .ToListAsync();

        return Ok(questions);
    }

    // GET filtros disponíveis
    [HttpGet("filters")]
    public async Task<ActionResult<object>> GetFilters(Guid goalId, Guid knowledgeId, Guid contentId)
    {
        var questions = await _context.Questions
            .Where(q => q.KnowledgeContentId == contentId)
            .ToListAsync();

        return Ok(new
        {
            disciplines = questions.Select(q => q.Discipline).Where(d => !string.IsNullOrWhiteSpace(d)).Distinct().OrderBy(d => d),
            topics = questions.Select(q => q.Topic).Where(t => !string.IsNullOrWhiteSpace(t)).Distinct().OrderBy(t => t),
            difficulties = questions.Select(q => q.Difficulty).Distinct().OrderBy(d => d)
        });
    }

    // POST
    [HttpPost]
    public async Task<ActionResult<object>> CreateQuestion(
        Guid goalId, Guid knowledgeId, Guid contentId,
        [FromBody] CreateQuestionDto dto)
    {
        var content = await _context.KnowledgeContents
            .FirstOrDefaultAsync(c => c.KnowledgeId == knowledgeId && c.Id == contentId);

        if (content == null) return NotFound("Content not found");

        if (dto.Alternatives.Count < 2)
            return BadRequest("A questão precisa de pelo menos 2 alternativas");

        if (!dto.Alternatives.Any(a => a.IsCorrect))
            return BadRequest("A questão precisa de pelo menos 1 alternativa correta");

        var question = new Question
        {
            Id = Guid.NewGuid(),
            Statement = dto.Statement,
            Explanation = dto.Explanation,
            Discipline = dto.Discipline,
            Topic = dto.Topic,
            Difficulty = dto.Difficulty,
            KnowledgeContentId = contentId,
            Alternatives = dto.Alternatives.Select((a, index) => new Alternative
            {
                Id = Guid.NewGuid(),
                Label = a.Label,
                Text = a.Text,
                IsCorrect = a.IsCorrect,
                Explanation = a.Explanation,
                Order = index
            }).ToList()
        };

        _context.Questions.Add(question);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetQuestions), new { goalId, knowledgeId, contentId }, new { question.Id });
    }

    // PUT
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateQuestion(
    Guid goalId, Guid knowledgeId, Guid contentId, Guid id,
    [FromBody] CreateQuestionDto dto)
    {
        var question = await _context.Questions
            .Include(q => q.Alternatives)
            .FirstOrDefaultAsync(q => q.KnowledgeContentId == contentId && q.Id == id);

        if (question == null) return NotFound();

        question.Statement = dto.Statement;
        question.Explanation = dto.Explanation;
        question.Discipline = dto.Discipline;
        question.Topic = dto.Topic;
        question.Difficulty = dto.Difficulty;

        // Atualiza alternativas existentes e adiciona novas
        var existingIds = question.Alternatives.Select(a => a.Id).ToHashSet();
        var newIds = new HashSet<Guid>();

        for (int i = 0; i < dto.Alternatives.Count; i++)
        {
            var altDto = dto.Alternatives[i];
            var existing = question.Alternatives.FirstOrDefault(a => a.Label == altDto.Label);

            if (existing != null)
            {
                existing.Text = altDto.Text;
                existing.IsCorrect = altDto.IsCorrect;
                existing.Explanation = altDto.Explanation;
                existing.Order = i;
                newIds.Add(existing.Id);
            }
            else
            {
                question.Alternatives.Add(new Alternative
                {
                    Id = Guid.NewGuid(),
                    Label = altDto.Label,
                    Text = altDto.Text,
                    IsCorrect = altDto.IsCorrect,
                    Explanation = altDto.Explanation,
                    Order = i,
                    QuestionId = question.Id
                });
            }
        }

        // Remove alternativas que não existem mais
        var toRemove = question.Alternatives
            .Where(a => !newIds.Contains(a.Id))
            .ToList();

        foreach (var alt in toRemove)
        {
            question.Alternatives.Remove(alt);
        }

        await _context.SaveChangesAsync();
        return NoContent();
    }

    // DELETE
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteQuestion(
        Guid goalId, Guid knowledgeId, Guid contentId, Guid id)
    {
        var question = await _context.Questions
            .FirstOrDefaultAsync(q => q.KnowledgeContentId == contentId && q.Id == id);

        if (question == null) return NotFound();

        _context.Questions.Remove(question);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}

public class CreateQuestionDto
{
    public string Statement { get; set; } = string.Empty;
    public string? Explanation { get; set; }
    public string? Discipline { get; set; }
    public string? Topic { get; set; }
    public DifficultyLevel Difficulty { get; set; } = DifficultyLevel.Medium;
    public List<CreateAlternativeDto> Alternatives { get; set; } = new();
}

public class CreateAlternativeDto
{
    public string Label { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public bool IsCorrect { get; set; }
    public string? Explanation { get; set; }
}