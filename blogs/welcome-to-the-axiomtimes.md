Papers have a word limit. The questions behind them do not. The AxiomTimes is where I write about the parts of image-based profiling that rarely make it into a methods section: why a pipeline step exists, what went wrong before it worked, and what I think the field should try next.

## What you will find here

- **Methods, explained.** Normalization, feature selection, batch correction and hit calling, one idea at a time.
- **Software notes.** Design decisions behind Pycytominer, CytoTable, copairs and Buscar.
- **Open questions.** 3D organoids, time-lapse imaging and deep learning features, and how we can tell whether they hold up.

Every screen starts the same way: a microscope images a plate, well by well, and a few wells stand out.

<div data-animation="scan"></div>

> A profile is only useful if someone else can reproduce it.

## A first example

Most profiling pipelines start with a few lines like these:

```python
from pycytominer import aggregate, normalize

profiles = aggregate(single_cells, strata=["Metadata_Plate", "Metadata_Well"])
normalized = normalize(profiles, method="standardize", samples="Metadata_treatment == 'DMSO'")
```

More soon. If there is a topic you want covered, [get in touch](index.html#contact).
