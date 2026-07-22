using KTTO.Infrastructure;
using KTTO.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KTTO.Controllers;

[ApiController]
[Route("api/goals/{goalId}/knowledges/{knowledgeId}/contents")]
public class KnowledgeContentController : ControllerBase
{
    private readonly KttoDbContext _context;

    public KnowledgeContentController(KttoDbContext context)
    {
        _context = context;
    }

    // GET: api/goals/{goalId}/knowledges/{knowledgeId}/contents
    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetContents(Guid goalId, Guid knowledgeId)
    {
        var knowledge = await _context.Knowledges
            .FirstOrDefaultAsync(k => k.GoalId == goalId && k.Id == knowledgeId);

        if (knowledge == null)
            return NotFound("Knowledge not found");

        var contents = await _context.KnowledgeContents
            .Where(c => c.KnowledgeId == knowledgeId)
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.Content,
                c.Category,
                c.Type,
                c.Link,
                c.MaterialType,
                c.CreatedAt,
                c.UpdatedAt,
                c.KnowledgeId
            })
            .ToListAsync();

        return Ok(contents);
    }

    // GET por tipo
    [HttpGet("type/{type}")]
    public async Task<ActionResult<IEnumerable<object>>> GetContentsByType(
        Guid goalId,
        Guid knowledgeId,
        ContentType type)
    {
        var knowledge = await _context.Knowledges
            .FirstOrDefaultAsync(k => k.GoalId == goalId && k.Id == knowledgeId);

        if (knowledge == null)
            return NotFound("Knowledge not found");

        var contents = await _context.KnowledgeContents
            .Where(c => c.KnowledgeId == knowledgeId && c.Type == type)
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new
            {
                c.Id,
                c.Title,
                c.Content,
                c.Category,
                c.Link,
                c.MaterialType,
                c.Type,
                c.CreatedAt,
                c.UpdatedAt,
                c.KnowledgeId
            })
            .ToListAsync();

        return Ok(contents);
    }

    // POST
    [HttpPost]
    public async Task<ActionResult<object>> CreateContent(
        Guid goalId,
        Guid knowledgeId,
        [FromBody] CreateContentDto dto)
    {
        var knowledge = await _context.Knowledges
            .FirstOrDefaultAsync(k => k.GoalId == goalId && k.Id == knowledgeId);

        if (knowledge == null)
            return NotFound("Knowledge not found");

        var content = new KnowledgeContent
        {
            Id = Guid.NewGuid(),
            Title = dto.Title,
            Content = dto.Content,
            Type = dto.Type,
            Category = dto.Category,
            Link = dto.Link,
            MaterialType = dto.MaterialType,
            KnowledgeId = knowledgeId
        };

        _context.KnowledgeContents.Add(content);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetContents),
            new { goalId, knowledgeId },
            new
            {
                content.Id,
                content.Title,
                content.Content,
                content.Type,
                content.Link,
                content.MaterialType,
                content.CreatedAt,
                content.KnowledgeId
            });
    }

    // PUT
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateContent(
        Guid goalId,
        Guid knowledgeId,
        Guid id,
        [FromBody] UpdateContentDto dto)
    {
        var content = await _context.KnowledgeContents
            .FirstOrDefaultAsync(c => c.KnowledgeId == knowledgeId && c.Id == id);

        if (content == null)
            return NotFound();

        content.Title = dto.Title;
        content.Content = dto.Content;
        content.Link = dto.Link;
        content.MaterialType = dto.MaterialType;
        content.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteContent(
        Guid goalId,
        Guid knowledgeId,
        Guid id)
    {
        var content = await _context.KnowledgeContents
            .FirstOrDefaultAsync(c => c.KnowledgeId == knowledgeId && c.Id == id);

        if (content == null)
            return NotFound();

        _context.KnowledgeContents.Remove(content);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}

public class CreateContentDto
{
    public string Title { get; set; } = string.Empty;
    public string? Content { get; set; }
    public ContentType Type { get; set; }
    public string? Category { get; set; }
    public string? Link { get; set; }
    public MaterialType? MaterialType { get; set; }
}

public class UpdateContentDto
{
    public string Title { get; set; } = string.Empty;
    public string? Content { get; set; }
    public string? Link { get; set; }
    public MaterialType? MaterialType { get; set; }
}