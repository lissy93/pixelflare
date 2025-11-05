<script>
  import { onMount } from 'svelte';

  let test = '123';
	onMount(() => {
    test = 'Mounted';
    console.log('Test page mounted');
   
	});
</script>

<p>
  This is a test page. Value: {test}
</p>
