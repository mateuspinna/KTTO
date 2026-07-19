using KTTO.Infrastructure;
using KTTO.Models;
using KTTO.Models.DTOS;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KTTO.Controllers;

[ApiController]
[Route("api/goals")]
public class GoalController : ControllerBase
{
	private readonly KttoDbContext _context;

	public GoalController(KttoDbContext context)
	{
		_context = context;
	}

	// GET: api/goals
	[HttpGet]
	public async Task<ActionResult<IEnumerable<object>>> GetGoals()
	{
		var goals = await _context.Goals
			.Select(g => new
			{
				g.Id,
				g.Name,
				g.Description,
				g.Deadline
				// Futuramente aqui você pode adicionar:
				// contagem de conhecimentos, progresso, etc.
			})
			.ToListAsync();

		return Ok(goals);
	}

	// GET: api/goals/{id}
	[HttpGet("{id}")]
	public async Task<ActionResult<Goal>> GetGoal(Guid id)
	{
		var goal = await _context.Goals.FindAsync(id);

		if (goal == null)
			return NotFound();

		return Ok(goal);
	}

	// POST: api/goals
	[HttpPost]
	public async Task<ActionResult<Goal>> CreateGoal([FromBody] CreateGoalDto dto)
	{
		var goal = new Goal
		{
			Id = Guid.NewGuid(),
			Name = dto.Name,
			Description = dto.Description,
			Deadline = dto.Deadline
		};

		_context.Goals.Add(goal);
		await _context.SaveChangesAsync();

		return CreatedAtAction(nameof(GetGoal), new { id = goal.Id }, goal);
	}

	// PUT: api/goals/{id}
	[HttpPut("{id}")]
	public async Task<IActionResult> UpdateGoal(Guid id, [FromBody] UpdateGoalDto dto)
	{
		var goal = await _context.Goals.FindAsync(id);

		if (goal == null)
			return NotFound();

		goal.Name = dto.Name;
		goal.Description = dto.Description;
		goal.Deadline = dto.Deadline;

		await _context.SaveChangesAsync();

		return NoContent();
	}

	// DELETE: api/goals/{id}
	[HttpDelete("{id}")]
	public async Task<IActionResult> DeleteGoal(Guid id)
	{
		var goal = await _context.Goals.FindAsync(id);

		if (goal == null)
			return NotFound();

		_context.Goals.Remove(goal);
		await _context.SaveChangesAsync();

		return NoContent();
	}
}