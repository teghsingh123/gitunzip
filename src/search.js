// Search through files in a zip folder

/**
 * First we need a function to flatten the nested tree into a list
 * {node, path} pairs.
 * The search needs to look through all the levels and not just the current level
 * 
 * 
 */

function flattenTree(tree, pathSoFar = "") { //a helper parameter for recursion
    //a top level node should look like {node, /}
    //anything below will be {node, /path//}

    let results = []; //flat list of every node found so far at all depths

    for (let node of tree) {
        const path = pathSoFar + node.name; //build this node's full path from where we are
        results.push({node,path});

        //if its a folder we have to go one level deeper and check its children too
        if (node.isFolder) {
            const nestedResults = flattenTree(node.children, path + "/"); //recurse, this call handles everything below this folder
            results.push(...nestedResults) //spread so we get individual entries, not one nested array
        }
    }
    return results; //give back the fully flattened list to whoever called

}

//The next function we need is to search through the flattened tree of files

function searchFiles(flattenedTree, query) {
    /**
     * The user should be able to search a file name or the name of a folder to see all the files in it
     * Or even a path of folders to be more specific (i.e. folder/subfolder)
     * 
     * case insensitive
     * 
     * I will use the .filter() method which give items that are true to the search condition
     */

    let results;

    results = flattenedTree.filter((entry) => {
        return entry.path.toLowerCase().includes(query.toLowerCase());
    });

    return results;
}

//we will hide the native github go to file search bar and inject our own that can search for files within zips
//Note that the user will have to first click preview zip on the zip they want to serarch through first in order to prevent unnecessary file downloads at the beginning which takes up memory and slows down the extension

function findGoToFileBox() { //first we find the search bar which has the text go to file in it
    const goToFileBox = document.querySelector('input[aria-label="Go to file"]').closest('[data-component="TextInput"]');

    return goToFileBox;
}

/**
 * Hides GitHub's native "Go to file" box and injects our own
 * search input right after it.
 * 
 */
function createZipSearchBox(goToFileBox) {
    // 1. hide goToFileBox (don't remove it — GitHub's own JS still owns it,
    //    same reasoning as hiding rawLink.parentElement in createZipLink)

    goToFileBox.style.display = 'none';

    // 2. create our own <input>, give it a class (e.g. 'gitunzip-search')
    //    and a placeholder like "Search zip files..."

    const searchBar = document.createElement('input');
    searchBar.className = 'gitunzip-search';
    searchBar.placeholder = 'Search zip files';
    

    // 3. insert it into the DOM right after goToFileBox

    goToFileBox.insertAdjacentElement('afterend', searchBar);


    //second element called result container

    const resultsContainer = document.createElement('div');
    resultsContainer.className = 'gitunzip-search-results';

    searchBar.insertAdjacentElement('afterend', resultsContainer);



    // 4. return the new input

    return {searchBar, resultsContainer};
}

//now that the results are loading properly in the console
//Now we add the dropdown menu

function renderSearchResults(results, container) {
    container.replaceChildren(); //clear previous results

    if (results.length === 0) {
        const message = document.createElement('div');
        message.textContent = 'No file found';
        container.appendChild(message);
        return;
    }

    //now we loop over the results and build a row for each one

    for (let result of results) {
        const row = document.createElement('div');
        row.textContent = result.path;
        row.addEventListener('click', () => {
            //console.log(result.node);

            //Now I am replacing printing the clicked on file/folder in the console with an actual click to view

            /**
             * First we find the visible browser container
             * If it doesnt exist, send message in console to first preview zip
             * If exists, call renderfileview but this time onBack will call rendersearchresults and go back to the search
             */

            const browserContainer = document.querySelector('.gitunzip-browser')

            if (!browserContainer) {
                console.log('preview the zip on this page first');
                return;
            } else {
                //rendering file using same function from when we view it normally
                // to prevent the function from calling immediately we have to do () => rendersearchresults...
                renderFileView(result.node, result.node.bytes, () => renderSearchResults(results, container), browserContainer) //here we use browsercontainer instead of container
                //browsercontainer is the zip browsing area whereas container is the search dropdown area
            }
        })

        container.appendChild(row); 
    }
}
