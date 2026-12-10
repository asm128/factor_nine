# Polarion comparison examples

The folder contains three imaginary work items for each project. Every file
uses the `item.data.attributes` and `item.data.relationships` shape displayed
by the comparison desktop.

| Comparison slot | Project | Work-item prefix | Example files |
|---|---|---|---|
| 1 | PheasantRun_BL | PRUN_BL | PRUN_BL-101, PRUN_BL-102, PRUN_BL-103 |
| 2 | Hallowford_BL | HFORD_BL | HFORD_BL-101, HFORD_BL-102, HFORD_BL-103 |
| 3 | TherryLines_BL | TLINES_BL | TLINES_BL-101, TLINES_BL-102, TLINES_BL-103 |

Suggested comparisons:

- `*-101`: API work items with different parameters, return values, statuses,
  components and checklist outcomes.
- `*-102`: test cases with different input/output tables and expected results.
- `*-103`: low-level requirements with different verification checklists and
  justifications.

Load one file into each matching project column. The table compares two loaded
projects immediately and expands to all three when the final file is selected.
PheasantRun is green, Hallowford blue and TherryLines violet; missing values
remain red and changed field names carry a gold marker.

The **JSON generator** viewport can create additional sets for these or other
projects. Enter each project name, work-item prefix and base update date;
select one or more `wi_*` types; choose a variation level and provide example
text. The generator combines known fields by type, deforms the example text,
and deliberately overlaps generated update-date ranges. Each result can be
loaded into any comparison column or downloaded as an individual JSON file.
